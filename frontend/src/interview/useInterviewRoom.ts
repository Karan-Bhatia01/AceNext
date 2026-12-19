import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "../lib/api";
import type { AnswerReply, InterviewSession, Turn } from "../lib/types";
import { useFaceSignals } from "../media/faceSignals";
import { useLiveTranscript } from "../media/liveTranscript";
import { speak, type Speech } from "./voice";

export type Phase =
  | "loading"
  | "lobby"
  | "speaking"
  | "listening"
  | "thinking"
  | "finished"
  | "error";

const QUESTION_DURATION = 60;

/** The question being asked: whatever the interviewer said last refers to it. */
export function currentQuestion(turns: Turn[]): number {
  return (
    [...turns].reverse().find((t) => t.speaker === "interviewer")
      ?.question_index ?? 0
  );
}

/**
 * Runs the interview room: lobby, then interviewer speaking, candidate answering, the
 * interviewer thinking, and so on until the closing line. Survives a page refresh.
 */
export function useInterviewRoom(interviewId: string) {
  const [phase, setPhaseState] = useState<Phase>("loading");
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const [failedAnswer, setFailedAnswer] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [typedText, setTypedText] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Callbacks fired by the mic and audio need the latest values, so they read these refs.
  const phaseRef = useRef<Phase>("loading");
  const sessionRef = useRef<InterviewSession | null>(null);
  const speech = useRef<Speech | null>(null);
  const submitRef = useRef<(text: string) => void>(() => {});
  const transcriptRef = useRef("");
  const typedTextRef = useRef("");
  const typingRef = useRef(false);
  const beginning = useRef(false);
  const [starting, setStarting] = useState(false);
  const [questionSecondsLeft, setQuestionSecondsLeft] = useState(QUESTION_DURATION);

  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const updateSession = useCallback((next: InterviewSession) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  useEffect(() => {
    if (phase !== "listening") return;

    const timer = window.setInterval(() => {
      setQuestionSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === "listening" && questionSecondsLeft === 0 && failedAnswer === null) {
      const answer = typingRef.current ? typedTextRef.current.trim() : transcriptRef.current;
      submitRef.current(answer);
    }
  }, [phase, questionSecondsLeft, failedAnswer]);

  const mic = useLiveTranscript();
  const { listen, measure, start: startMic, stop: stopMic } = mic;
  const camera = useFaceSignals();
  const {
    beginAnswer,
    endAnswer,
    start: startCamera,
    stop: stopCamera,
  } = camera;
  useEffect(() => {
    transcriptRef.current = mic.transcript;
  }, [mic.transcript]);

  useEffect(() => {
    typedTextRef.current = typedText;
  }, [typedText]);

  useEffect(() => {
    api<InterviewSession>(`/interviews/${interviewId}/session`)
      .then((loaded) => {
        updateSession(loaded);
        setElapsedSeconds(loaded.elapsed_seconds);
        setQuestionSecondsLeft(loaded.question_seconds_left);
        setTyping(loaded.interview.settings.mode === "text");
        setPhase(
          loaded.interview.status === "completed" ? "finished" : "lobby",
        );
      })
      .catch((err) => {
        setError(errorMessage(err));
        setPhase("error");
      });
  }, [interviewId, setPhase, updateSession]);

  // Count elapsed time from when the interview starts until it finishes.
  const running =
    phase === "speaking" || phase === "listening" || phase === "thinking";
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(
      () => setElapsedSeconds((s) => s + 1),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [running]);

  const sayTurn = useCallback(
    async (turn: Turn, finished: boolean, remainingSeconds = QUESTION_DURATION) => {
      const current = sessionRef.current;
      if (!current) return;
      listen(false);
      setCaption(turn.text);
      setPhase("speaking");
      speech.current = await speak(
        turn.text,
        current.voice,
        `/interviews/${interviewId}/turns/${turn.id}/audio`,
      );
      await speech.current.done;
      speech.current = null;
      if (phaseRef.current === "finished") return; // ended while the interviewer was talking
      if (finished) {
        stopMic();
        stopCamera();
        setPhase("finished");
        return;
      }
      transcriptRef.current = "";
      typedTextRef.current = "";
      setTypedText("");
      setQuestionSecondsLeft(remainingSeconds);
      listen(true);
      beginAnswer();
      setPhase("listening");
    },
    [beginAnswer, interviewId, listen, setPhase, stopCamera, stopMic],
  );

  const submit = useCallback(
    async (text: string) => {
      const current = sessionRef.current;
      if (phaseRef.current !== "listening" || !current) return;
      // Measure how the answer was delivered before the mic moves on.
      const delivery = text && !typingRef.current ? measure() : null;
      const face = endAnswer();
      setFailedAnswer(null);
      setPhase("thinking");
      listen(false);
      try {
        const body = JSON.stringify({ text, delivery, face });
        const reply = await api<AnswerReply>(
          `/interviews/${interviewId}/answer`,
          { method: "POST", body },
        );
        updateSession({ ...current, turns: [...current.turns, reply.turn] });
        await sayTurn(reply.turn, reply.done);
      } catch (err) {
        setError(errorMessage(err));
        setFailedAnswer(text);
        setPhase("listening");
      }
    },
    [endAnswer, interviewId, listen, measure, sayTurn, setPhase, updateSession],
  );

  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);

  useEffect(() => {
    typingRef.current = typing;
  }, [typing]);

  async function begin() {
    let current = sessionRef.current;
    // A second click while starting would open a second mic and voice.
    if (!current || beginning.current) return;
    beginning.current = true;
    setStarting(true);
    setError("");
    try {
      // The camera is optional. No working mic: carry on with typed answers rather than getting stuck.
      const [micWorks] = await Promise.all([
        typing ? true : startMic(),
        startCamera(),
      ]);
      if (!micWorks) setTyping(true);
      if (current.interview.status === "ready") {
        current = await api<InterviewSession>(
          `/interviews/${interviewId}/start`,
          { method: "POST" },
        );
        updateSession(current);
        setElapsedSeconds(current.elapsed_seconds);
      }
      const last = [...current.turns]
        .reverse()
        .find((t) => t.speaker === "interviewer");
      if (last) await sayTurn(last, false, current.question_seconds_left);
    } catch (err) {
      beginning.current = false; // let "Try again" start it afresh
      setStarting(false);
      setError(errorMessage(err));
      setPhase("error");
    }
  }

  async function end() {
    setPhase("finished");
    speech.current?.stop();
    stopMic();
    stopCamera();
    await api(`/interviews/${interviewId}/end`, { method: "POST" }).catch(
      () => {},
    );
  }

  return {
    phase,
    session,
    caption,
    questionSecondsLeft,
    error: error || mic.error,
    failedAnswer,
    typing,
    typedText,
    setTypedText,
    elapsedSeconds,
    answer: mic.transcript,
    micLevel: mic.level,
    cameraStream: camera.stream,
    begin,
    starting,
    submit,
    end,
    skipVoice: () => speech.current?.stop(),
    switchToTyping: () => setTyping(true),
  };
}
