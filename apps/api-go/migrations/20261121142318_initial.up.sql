-- create enum type "project_role"
CREATE TYPE "project_role" AS ENUM ('admin', 'member', 'viewer');
-- create enum type "methodology"
CREATE TYPE "methodology" AS ENUM ('scrum', 'kanban');
-- create enum type "sprint_state"
CREATE TYPE "sprint_state" AS ENUM ('planned', 'active', 'closed');
-- create enum type "work_item_type"
CREATE TYPE "work_item_type" AS ENUM ('epic', 'feature', 'story', 'bug', 'task');
-- create enum type "work_item_status"
CREATE TYPE "work_item_status" AS ENUM ('todo', 'in_progress', 'in_review', 'blocked', 'done');
-- create enum type "priority"
CREATE TYPE "priority" AS ENUM ('highest', 'high', 'medium', 'low', 'lowest');
-- create enum type "work_item_link_kind"
CREATE TYPE "work_item_link_kind" AS ENUM ('related', 'precedes', 'causes');
-- create enum type "time_off_type"
CREATE TYPE "time_off_type" AS ENUM ('vacation', 'sick', 'half', 'other');
-- create enum type "activity_action"
CREATE TYPE "activity_action" AS ENUM ('created', 'updated', 'status_changed', 'assigned', 'sprint_changed', 'commented', 'linked', 'attached', 'deleted');
-- create enum type "notification_type"
CREATE TYPE "notification_type" AS ENUM ('assigned', 'mentioned', 'commented', 'status_changed', 'sprint_starting', 'sprint_ending');
-- create enum type "push_platform"
CREATE TYPE "push_platform" AS ENUM ('ios', 'android', 'web');
-- create "rate_limits" table
CREATE TABLE "rate_limits" (
  "id" uuid NOT NULL,
  "key" character varying(255) NOT NULL,
  "count" integer NOT NULL,
  "last_request_at" bigint NOT NULL,
  PRIMARY KEY ("id")
);
-- create index "idx_rate_limits_key" to table: "rate_limits"
CREATE UNIQUE INDEX "idx_rate_limits_key" ON "rate_limits" ("key");
-- create "users" table
CREATE TABLE "users" (
  "id" uuid NOT NULL,
  "email" character varying(255) NOT NULL,
  "password" character varying(255) NULL,
  "email_verified_at" timestamptz NULL,
  "first_name" character varying(255) NULL,
  "last_name" character varying(255) NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL,
  "two_factor_enabled" boolean NOT NULL DEFAULT false,
  PRIMARY KEY ("id")
);
-- create index "idx_users_email" to table: "users"
CREATE UNIQUE INDEX "idx_users_email" ON "users" ("email");
-- create "verifications" table
CREATE TABLE "verifications" (
  "id" uuid NOT NULL,
  "subject" character varying(255) NOT NULL,
  "value" text NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL,
  PRIMARY KEY ("id")
);
-- create index "idx_verifications_subject" to table: "verifications"
CREATE INDEX "idx_verifications_subject" ON "verifications" ("subject");
-- create index "idx_verifications_value" to table: "verifications"
CREATE UNIQUE INDEX "idx_verifications_value" ON "verifications" ("value");
-- create "accounts" table
CREATE TABLE "accounts" (
  "id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "provider" character varying(255) NOT NULL,
  "provider_account_id" character varying(255) NULL,
  "access_token" text NOT NULL,
  "refresh_token" text NULL,
  "access_token_expires_at" timestamptz NULL,
  "scope" character varying(255) NOT NULL,
  "id_token" text NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_accounts_users_user_id" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE RESTRICT
);
-- create index "idx_accounts_provider_provider_account_id" to table: "accounts"
CREATE UNIQUE INDEX "idx_accounts_provider_provider_account_id" ON "accounts" ("provider", "provider_account_id");
-- create index "idx_accounts_user_id_provider" to table: "accounts"
CREATE INDEX "idx_accounts_user_id_provider" ON "accounts" ("user_id");
-- create "organizations" table
CREATE TABLE "organizations" (
  "id" uuid NOT NULL,
  "name" character varying(255) NOT NULL,
  "slug" character varying(255) NOT NULL,
  "logo" character varying(255) NULL,
  "metadata" jsonb NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id")
);
-- create index "idx_organizations_slug" to table: "organizations"
CREATE UNIQUE INDEX "idx_organizations_slug" ON "organizations" ("slug");
-- create "projects" table
CREATE TABLE "projects" (
  "id" uuid NOT NULL,
  "organization_id" uuid NOT NULL,
  "key" character varying(255) NOT NULL,
  "name" character varying(255) NOT NULL,
  "description" text NULL,
  "methodology" "methodology" NOT NULL DEFAULT 'scrum',
  "next_item_number" integer NOT NULL DEFAULT 1,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "archived_at" timestamptz NULL,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_projects_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_projects_org_key" to table: "projects"
CREATE UNIQUE INDEX "idx_projects_org_key" ON "projects" ("organization_id", "key");
-- create "sprints" table
CREATE TABLE "sprints" (
  "id" uuid NOT NULL,
  "project_id" uuid NOT NULL,
  "name" character varying(255) NOT NULL,
  "goal" text NULL,
  "start_date" date NOT NULL,
  "end_date" date NOT NULL,
  "state" "sprint_state" NOT NULL DEFAULT 'planned',
  "started_at" timestamptz NULL,
  "closed_at" timestamptz NULL,
  "capacity" numeric(4,1) NULL DEFAULT 0,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_sprints_project" FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "chk_sprints_dates" CHECK (end_date >= start_date)
);
-- create index "idx_sprints_one_active_per_project" to table: "sprints"
CREATE UNIQUE INDEX "idx_sprints_one_active_per_project" ON "sprints" ("project_id") WHERE (state = 'active'::sprint_state);
-- create index "idx_sprints_project_start_date" to table: "sprints"
CREATE INDEX "idx_sprints_project_start_date" ON "sprints" ("project_id", "start_date");
-- create "work_items" table
CREATE TABLE "work_items" (
  "id" uuid NOT NULL,
  "project_id" uuid NOT NULL,
  "number" integer NOT NULL,
  "type" "work_item_type" NOT NULL,
  "title" text NOT NULL,
  "description" jsonb NOT NULL DEFAULT '{"type": "doc"}',
  "criteria" jsonb NOT NULL DEFAULT '[]',
  "status" "work_item_status" NOT NULL DEFAULT 'todo',
  "at_risk" boolean NOT NULL DEFAULT false,
  "priority" "priority" NOT NULL DEFAULT 'medium',
  "points" integer NULL,
  "tags" text[] NOT NULL DEFAULT '{}',
  "start_date" date NULL,
  "target_date" date NULL,
  "sprint_id" uuid NULL,
  "rank" text NOT NULL COLLATE "C",
  "parent_id" uuid NULL,
  "assignee_id" uuid NULL,
  "reporter_id" uuid NULL,
  "completed_at" timestamptz NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deleted_at" timestamptz NULL,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_work_items_assignee" FOREIGN KEY ("assignee_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT "fk_work_items_parent" FOREIGN KEY ("parent_id") REFERENCES "work_items" ("id") ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT "fk_work_items_project" FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_work_items_reporter" FOREIGN KEY ("reporter_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT "fk_work_items_sprint" FOREIGN KEY ("sprint_id") REFERENCES "sprints" ("id") ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT "chk_work_items_dates" CHECK ((target_date IS NULL) OR (start_date IS NULL) OR (target_date >= start_date)),
  CONSTRAINT "chk_work_items_parent" CHECK (parent_id <> id),
  CONSTRAINT "chk_work_items_points" CHECK ((points >= 0) AND (points <= 34))
);
-- create index "idx_work_items_assignee_status" to table: "work_items"
CREATE INDEX "idx_work_items_assignee_status" ON "work_items" ("assignee_id", "status");
-- create index "idx_work_items_parent_id" to table: "work_items"
CREATE INDEX "idx_work_items_parent_id" ON "work_items" ("parent_id");
-- create index "idx_work_items_project_number" to table: "work_items"
CREATE UNIQUE INDEX "idx_work_items_project_number" ON "work_items" ("project_id", "number");
-- create index "idx_work_items_project_sprint_rank" to table: "work_items"
CREATE INDEX "idx_work_items_project_sprint_rank" ON "work_items" ("project_id", "sprint_id", "rank");
-- create index "idx_work_items_project_type_start_date" to table: "work_items"
CREATE INDEX "idx_work_items_project_type_start_date" ON "work_items" ("project_id", "type", "start_date");
-- create "activities" table
CREATE TABLE "activities" (
  "id" uuid NOT NULL,
  "project_id" uuid NOT NULL,
  "work_item_id" uuid NULL,
  "actor_id" uuid NULL,
  "action" "activity_action" NOT NULL,
  "data" jsonb NOT NULL DEFAULT '{}',
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_activities_actor" FOREIGN KEY ("actor_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT "fk_activities_project" FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_activities_work_item" FOREIGN KEY ("work_item_id") REFERENCES "work_items" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_activities_project_created_at" to table: "activities"
CREATE INDEX "idx_activities_project_created_at" ON "activities" ("project_id", "created_at" DESC);
-- create index "idx_activities_work_item_created_at" to table: "activities"
CREATE INDEX "idx_activities_work_item_created_at" ON "activities" ("work_item_id", "created_at");
-- create "attachments" table
CREATE TABLE "attachments" (
  "id" uuid NOT NULL,
  "work_item_id" uuid NULL,
  "uploaded_by_id" uuid NULL,
  "file_name" character varying(255) NOT NULL,
  "storage_key" character varying(255) NOT NULL,
  "mime_type" character varying(255) NOT NULL,
  "size_bytes" integer NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_attachments_uploaded_by" FOREIGN KEY ("uploaded_by_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT "fk_attachments_work_item" FOREIGN KEY ("work_item_id") REFERENCES "work_items" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_attachments_storage_key" to table: "attachments"
CREATE UNIQUE INDEX "idx_attachments_storage_key" ON "attachments" ("storage_key");
-- create index "idx_attachments_work_item_id" to table: "attachments"
CREATE INDEX "idx_attachments_work_item_id" ON "attachments" ("work_item_id");
-- create "comments" table
CREATE TABLE "comments" (
  "id" uuid NOT NULL,
  "work_item_id" uuid NOT NULL,
  "author_id" uuid NULL,
  "body" jsonb NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "edited_at" timestamptz NULL,
  "deleted_at" timestamptz NULL,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_comments_author" FOREIGN KEY ("author_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT "fk_comments_work_item" FOREIGN KEY ("work_item_id") REFERENCES "work_items" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_comments_work_item_created_at" to table: "comments"
CREATE INDEX "idx_comments_work_item_created_at" ON "comments" ("work_item_id", "created_at");
-- create "holidays" table
CREATE TABLE "holidays" (
  "id" uuid NOT NULL,
  "project_id" uuid NOT NULL,
  "date" date NOT NULL,
  "name" character varying(255) NOT NULL,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_holidays_project" FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_holidays_project_date" to table: "holidays"
CREATE UNIQUE INDEX "idx_holidays_project_date" ON "holidays" ("project_id", "date");
-- create "notifications" table
CREATE TABLE "notifications" (
  "id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "actor_id" uuid NULL,
  "type" "notification_type" NOT NULL,
  "work_item_id" uuid NULL,
  "sprint_id" uuid NULL,
  "read_at" timestamptz NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_notifications_actor" FOREIGN KEY ("actor_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT "fk_notifications_sprint" FOREIGN KEY ("sprint_id") REFERENCES "sprints" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_notifications_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_notifications_work_item" FOREIGN KEY ("work_item_id") REFERENCES "work_items" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_notifications_user_created_at" to table: "notifications"
CREATE INDEX "idx_notifications_user_created_at" ON "notifications" ("user_id", "created_at" DESC);
-- create "organization_invitations" table
CREATE TABLE "organization_invitations" (
  "id" uuid NOT NULL,
  "organization_id" uuid NOT NULL,
  "inviter_id" uuid NULL,
  "email" character varying(255) NOT NULL,
  "roles" text NULL,
  "status" character varying(255) NOT NULL,
  "token" text NOT NULL,
  "expires_at" timestamptz NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_organization_invitations_inviter" FOREIGN KEY ("inviter_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT "fk_organization_invitations_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_organization_invitations_email" to table: "organization_invitations"
CREATE INDEX "idx_organization_invitations_email" ON "organization_invitations" ("email");
-- create index "idx_organization_invitations_org" to table: "organization_invitations"
CREATE INDEX "idx_organization_invitations_org" ON "organization_invitations" ("organization_id");
-- create index "idx_organization_invitations_token" to table: "organization_invitations"
CREATE UNIQUE INDEX "idx_organization_invitations_token" ON "organization_invitations" ("token");
-- create "organization_members" table
CREATE TABLE "organization_members" (
  "id" uuid NOT NULL,
  "organization_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_organization_members_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_organization_members_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_organization_members_org_user" to table: "organization_members"
CREATE UNIQUE INDEX "idx_organization_members_org_user" ON "organization_members" ("organization_id", "user_id");
-- create "organization_member_roles" table
CREATE TABLE "organization_member_roles" (
  "id" uuid NOT NULL,
  "member_id" uuid NOT NULL,
  "organization_id" uuid NOT NULL,
  "role" character varying(255) NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_organization_member_roles_member" FOREIGN KEY ("member_id") REFERENCES "organization_members" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_organization_member_roles_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_organization_member_roles_member_role" to table: "organization_member_roles"
CREATE UNIQUE INDEX "idx_organization_member_roles_member_role" ON "organization_member_roles" ("member_id", "role");
-- create "passkeys" table
CREATE TABLE "passkeys" (
  "id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "name" character varying(255) NULL,
  "credential_id" text NOT NULL,
  "public_key" text NOT NULL,
  "sign_count" bigint NOT NULL DEFAULT 0,
  "transports" text NULL,
  "aaguid" character varying(255) NOT NULL,
  "backup_eligible" boolean NOT NULL DEFAULT false,
  "backup_state" boolean NOT NULL DEFAULT false,
  "last_used_at" timestamptz NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_passkeys_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_passkeys_credential_id" to table: "passkeys"
CREATE UNIQUE INDEX "idx_passkeys_credential_id" ON "passkeys" ("credential_id");
-- create index "idx_passkeys_user_id" to table: "passkeys"
CREATE INDEX "idx_passkeys_user_id" ON "passkeys" ("user_id");
-- create "project_members" table
CREATE TABLE "project_members" (
  "project_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "role" "project_role" NOT NULL DEFAULT 'member',
  "title" character varying(255) NULL,
  "estimates" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("project_id", "user_id"),
  CONSTRAINT "fk_project_members_project" FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_project_members_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_project_members_user_id" to table: "project_members"
CREATE INDEX "idx_project_members_user_id" ON "project_members" ("user_id");
-- create "project_settings" table
CREATE TABLE "project_settings" (
  "id" uuid NOT NULL,
  "project_id" uuid NOT NULL,
  "sprint_duration" integer NULL DEFAULT 14,
  "sprint_starts_on" integer NULL DEFAULT 1,
  "start_sprint_automatically" boolean NOT NULL DEFAULT true,
  "carry_over_incomplete_work" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_project_settings_project" FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_project_settings_project_id" to table: "project_settings"
CREATE UNIQUE INDEX "idx_project_settings_project_id" ON "project_settings" ("project_id");
-- create "push_devices" table
CREATE TABLE "push_devices" (
  "id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "fid" character varying(255) NOT NULL,
  "platform" "push_platform" NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_push_devices_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_push_devices_fid" to table: "push_devices"
CREATE UNIQUE INDEX "idx_push_devices_fid" ON "push_devices" ("fid");
-- create index "idx_push_devices_user_id" to table: "push_devices"
CREATE INDEX "idx_push_devices_user_id" ON "push_devices" ("user_id");
-- create "sessions" table
CREATE TABLE "sessions" (
  "id" uuid NOT NULL,
  "token" character varying(255) NOT NULL,
  "user_id" uuid NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" timestamptz NOT NULL,
  "last_access" timestamptz NOT NULL,
  "metadata" jsonb NULL,
  "active_organization_id" uuid NULL,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_sessions_user_id" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE RESTRICT
);
-- create index "idx_sessions_active_organization" to table: "sessions"
CREATE INDEX "idx_sessions_active_organization" ON "sessions" ("active_organization_id");
-- create index "idx_sessions_token" to table: "sessions"
CREATE UNIQUE INDEX "idx_sessions_token" ON "sessions" ("token");
-- create index "idx_sessions_user_id" to table: "sessions"
CREATE INDEX "idx_sessions_user_id" ON "sessions" ("user_id");
-- create "sprint_capacities" table
CREATE TABLE "sprint_capacities" (
  "sprint_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "adjustment_days" numeric(4,1) NOT NULL,
  PRIMARY KEY ("sprint_id", "user_id"),
  CONSTRAINT "fk_sprint_capacities_sprint" FOREIGN KEY ("sprint_id") REFERENCES "sprints" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_sprint_capacities_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create "time_offs" table
CREATE TABLE "time_offs" (
  "id" uuid NOT NULL,
  "organization_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "type" "time_off_type" NOT NULL,
  "start_date" date NOT NULL,
  "end_date" date NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_time_offs_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_time_offs_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "chk_time_offs_dates" CHECK (end_date >= start_date),
  CONSTRAINT "chk_time_offs_half" CHECK ((type <> 'half'::time_off_type) OR (start_date = end_date))
);
-- create index "idx_time_offs_org_dates" to table: "time_offs"
CREATE INDEX "idx_time_offs_org_dates" ON "time_offs" ("organization_id", "start_date", "end_date");
-- create index "idx_time_offs_user_start_date" to table: "time_offs"
CREATE INDEX "idx_time_offs_user_start_date" ON "time_offs" ("user_id", "start_date");
-- create "two_factors" table
CREATE TABLE "two_factors" (
  "id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "secret" character varying(255) NULL,
  "backup_codes" text NULL,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_two_factors_users_user_id" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_two_factors_user_id" to table: "two_factors"
CREATE UNIQUE INDEX "idx_two_factors_user_id" ON "two_factors" ("user_id");
-- create "user_preferences" table
CREATE TABLE "user_preferences" (
  "id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "project_id" uuid NOT NULL,
  "widgets" text[] NOT NULL DEFAULT '{}',
  "theme" character varying(255) NOT NULL DEFAULT 'light',
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_user_preferences_project" FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_user_preferences_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE CASCADE
);
-- create index "idx_user_preferences_user_project" to table: "user_preferences"
CREATE UNIQUE INDEX "idx_user_preferences_user_project" ON "user_preferences" ("user_id", "project_id");
-- create "work_item_links" table
CREATE TABLE "work_item_links" (
  "id" uuid NOT NULL,
  "from_id" uuid NOT NULL,
  "to_id" uuid NOT NULL,
  "kind" "work_item_link_kind" NOT NULL,
  "created_by_id" uuid NULL,
  "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  CONSTRAINT "fk_work_item_links_created_by" FOREIGN KEY ("created_by_id") REFERENCES "users" ("id") ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT "fk_work_item_links_from" FOREIGN KEY ("from_id") REFERENCES "work_items" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "fk_work_item_links_to" FOREIGN KEY ("to_id") REFERENCES "work_items" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT "chk_work_item_links_related_ordered" CHECK ((kind <> 'related'::work_item_link_kind) OR (from_id < to_id)),
  CONSTRAINT "chk_work_item_links_self" CHECK (from_id <> to_id)
);
-- create index "idx_work_item_links_from_to_kind" to table: "work_item_links"
CREATE UNIQUE INDEX "idx_work_item_links_from_to_kind" ON "work_item_links" ("from_id", "to_id", "kind");
-- create index "idx_work_item_links_to_id" to table: "work_item_links"
CREATE INDEX "idx_work_item_links_to_id" ON "work_item_links" ("to_id");
