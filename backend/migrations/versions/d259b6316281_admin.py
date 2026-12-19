"""Administration and practice content. Keep private tables outside the Data API."""

from alembic import op

revision = "d259b6316281"
down_revision = "3c9f5ab14153"

DDL = """
CREATE SCHEMA acenext;
REVOKE ALL ON SCHEMA acenext FROM PUBLIC;
CREATE TABLE acenext.accounts (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 is_admin boolean NOT NULL DEFAULT false,
 suspended boolean NOT NULL DEFAULT false CHECK (NOT (suspended AND is_admin)),
 subscribed_email text,
 token uuid UNIQUE NOT NULL DEFAULT gen_random_uuid()
);
CREATE VIEW acenext.directory AS
 SELECT u.id, u.email, p.full_name, u.created_at,
 coalesce(a.suspended,false) AS suspended, coalesce(a.is_admin,false) AS is_admin,
 coalesce(a.subscribed_email=u.email AND u.email_confirmed_at IS NOT NULL,false) AS subscribed
 FROM auth.users u LEFT JOIN public.profiles p ON p.id=u.id
 LEFT JOIN acenext.accounts a ON a.id=u.id WHERE u.deleted_at IS NULL;
CREATE TABLE acenext.companies (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE
);
CREATE UNIQUE INDEX company_lower ON acenext.companies(lower(name));
CREATE TABLE acenext.questions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES acenext.companies,
 role text NOT NULL, category text NOT NULL, difficulty text NOT NULL, question text NOT NULL,
 answer text NOT NULL, explanation text NOT NULL, publish_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX question_company ON acenext.questions(company_id);
CREATE INDEX question_date ON acenext.questions(publish_at);
CREATE TABLE acenext.announcements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), message text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE acenext.engagement (
 question_id uuid NOT NULL REFERENCES acenext.questions ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(question_id,user_id)
);
CREATE INDEX engagement_date ON acenext.engagement(created_at);
CREATE TABLE acenext.issues (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), category text NOT NULL, severity text NOT NULL,
 message text NOT NULL, status text NOT NULL DEFAULT 'open', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX issue_date ON acenext.issues(status,created_at);
CREATE TABLE acenext.audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor uuid NOT NULL,
 action text NOT NULL,target text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE acenext.usage (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, provider text NOT NULL,
 units int NOT NULL, unit text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX usage_date ON acenext.usage(created_at);
CREATE TABLE acenext.campaigns (
 id uuid PRIMARY KEY, subject text NOT NULL, body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE acenext.deliveries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), campaign_id uuid NOT NULL REFERENCES acenext.campaigns,
 user_id uuid REFERENCES auth.users ON DELETE SET NULL, consent uuid NOT NULL,
 status text NOT NULL DEFAULT 'queued', attempts int NOT NULL DEFAULT 0,
 provider_id text, provider_event text, updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(campaign_id,user_id)
);
CREATE INDEX delivery_queue ON acenext.deliveries(status,updated_at);
CREATE INDEX delivery_user ON acenext.deliveries(user_id)
"""


def upgrade():
    for statement in DDL.split(";"):
        op.execute(statement)


def downgrade():
    op.execute("DROP VIEW acenext.directory")
    for table in (
        "deliveries",
        "campaigns",
        "usage",
        "audit",
        "issues",
        "engagement",
        "announcements",
        "questions",
        "companies",
        "accounts",
    ):
        op.execute(f"DROP TABLE acenext.{table}")
    op.execute("DROP SCHEMA acenext")
