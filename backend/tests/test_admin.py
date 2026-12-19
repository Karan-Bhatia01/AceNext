"""Only run against the disposable local database described in docs/ADMIN.md."""

import os
import re
import unittest
from datetime import UTC, datetime, timedelta
from unittest.mock import patch
from uuid import uuid4

import httpx
from sqlalchemy import text


@unittest.skipUnless(os.getenv("ACENEXT_ADMIN_TEST") == "1", "requires disposable PostgreSQL")
class AdminTest(unittest.IsolatedAsyncioTestCase):
    async def test_workflow(self):
        from app.admin.mail import deliver
        from app.core.config import get_settings
        from app.core.db import SessionLocal, engine
        from app.main import app

        self.assertEqual(engine.url.host, "127.0.0.1")
        self.assertEqual(engine.url.port, 55491)
        await self.enterAsyncContext(app.router.lifespan_context(app))
        self.assertTrue(app.state.admin_ready)
        a, b = uuid4(), uuid4()
        async with SessionLocal() as db:
            for uid in [a, b]:
                await db.execute(
                    text(
                        "INSERT INTO auth.users(id,email,email_confirmed_at) VALUES(:id,:email,now())"
                    ),
                    {"id": uid, "email": f"{uid}@example.test"},
                )
            await db.execute(
                text("INSERT INTO acenext.accounts(id,is_admin) VALUES(:id,true)"), {"id": a}
            )
            await db.commit()
        settings = get_settings()
        self.enterContext(patch.object(settings, "resend_api_key", "mock"))
        self.enterContext(patch.object(settings, "mail_from", "test@example.test"))
        self.enterContext(patch.object(settings, "public_api_url", "https://test.invalid"))
        self.enterContext(
            patch(
                "app.core.auth.verify_token",
                side_effect=lambda token: {"sub": token, "email": f"{token}@example.test"},
            )
        )
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:

            async def call(method, path, user=a, data=None, expected=200):
                headers = {"Authorization": f"Bearer {user}"} if user else {}
                r = await client.request(method, path, headers=headers, json=data)
                self.assertEqual(r.status_code, expected, (path, r.text[:300]))
                return (
                    r.json() if "application/json" in r.headers.get("Content-Type", "") else r.text
                )

            for path, methods in app.openapi()["paths"].items():
                if not path.startswith("/admin/"):
                    continue
                for method in methods:
                    uri = re.sub(r"\{[^}]+\}", str(b), path)
                    await call(method, uri, b, expected=403)
                    await call(method, uri, None, expected=401)
            await call("GET", "/admin/access")
            company = await call("POST", "/admin/companies", a, {"name": str(a)})
            cid = company["id"]
            draft = {
                "company_id": cid,
                "role": "Dev",
                "category": "Web",
                "difficulty": "easy",
                "question": str(a),
                "answer": "Example",
                "explanation": "Reason",
            }
            from app.core.llm import LLMError

            topic = {k: draft[k] for k in ("company_id", "role", "category", "difficulty")}
            with patch("app.admin.content.ask_for_json", side_effect=LLMError("unavailable")):
                await call("POST", "/admin/generate", a, topic, 502)
            self.assertIn("AI", [i["category"] for i in await call("GET", "/admin/issues")])
            question = await call("POST", "/admin/questions", a, draft)
            qid = question["id"]
            reveal = "/community/questions/" + qid
            await call("POST", reveal, b, expected=404)
            for days in [1, -1]:
                draft["publish_at"] = (datetime.now(UTC) + timedelta(days=days)).isoformat()
                await call("PUT", "/admin/questions/" + qid, a, draft)
                await call("POST", reveal, b, expected=404 if days == 1 else 200)
            await call("GET", "/community", b)
            self.assertEqual(
                len(await call("GET", "/admin/questions?status=published&company=" + cid)), 1
            )
            await call(
                "POST",
                "/admin/import",
                a,
                {
                    "csv_text": f"company,role,category,difficulty,question,answer,explanation\n{a},Dev,Web,easy,Test,A,B"
                },
            )
            await call("POST", "/admin/announcements", a, {"message": "Welcome"})
            await call("GET", "/admin/announcements")
            await call("GET", "/admin/users")
            await call("PATCH", f"/admin/users/{a}", a, {"suspended": True}, 409)
            for state in [True, False]:
                await call("PATCH", f"/admin/users/{b}", a, {"suspended": state})
                await call("GET", "/me", b, expected=403 if state else 200)
            await call("POST", "/feedback", b, {"message": "Example feedback"})
            issues = await call("GET", "/admin/issues")
            await call("PATCH", "/admin/issues/" + issues[0]["id"], a, {"status": "resolved"})
            self.assertGreater((await call("GET", "/admin/analytics"))["totals"]["reveals"], 0)
            await call("GET", "/admin/audit")
            post = {
                "id": str(uuid4()),
                "subject": "Test",
                "body": "Hi",
                "recipients": [str(b)],
                "everyone": False,
                "confirmed": True,
            }
            await call("POST", "/admin/campaigns", a, post, 422)
            await call("PUT", "/subscription", b, {"subscribed": True})
            await call("POST", "/admin/campaigns", a, post)
            await call("POST", "/admin/campaigns", a, post, 409)
            await call("POST", "/admin/campaigns", a, {**post, "id": str(uuid4())})
            sent = []

            def send(req):
                import json

                sent.append(json.loads(req.content)["text"])
                return httpx.Response(200, json={"id": "test"})

            async with httpx.AsyncClient(transport=httpx.MockTransport(send)) as mock:
                async with SessionLocal() as db:
                    await deliver(db, mock)
                self.assertEqual(len(sent), 1)
                await call("POST", sent[0].split("test.invalid")[1], None)
                import asyncio

                await asyncio.sleep(1.05)
                async with SessionLocal() as db:
                    await deliver(db, mock)
                self.assertEqual(len(sent), 1)
            await call("GET", "/admin/campaigns")
            delivery = await call("GET", "/admin/campaigns/" + post["id"])
            self.assertEqual(delivery[0]["status"], "accepted")
            response = httpx.Response(
                200,
                request=httpx.Request("GET", "https://test.invalid"),
                json={"last_event": "delivered"},
            )
            with patch("httpx.AsyncClient.get", return_value=response):
                await call("POST", "/admin/deliveries/" + delivery[0]["id"] + "/refresh")
            checked = await call("GET", "/admin/campaigns/" + post["id"])
            self.assertEqual(checked[0]["provider_event"], "delivered")
