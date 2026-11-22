-- App schema, ported from apps/api/prisma/schema.prisma. Atlas's desired state: edit this, then
-- diff it into a migration. Don't apply it directly.
-- Limen's tables (users, accounts, sessions, organizations, organization_*, passkeys,
-- two_factors, verifications, rate_limits) live in migrations/ and aren't repeated here.
-- Table names follow GORM's default naming (snake_case plural of the struct name), so the
-- models need no TableName(). GORM fills created_at and updated_at.
-- Targets Postgres 18. Ids are UUIDv7, so they sort by creation. The app generates them, so
-- the id columns have no default, though Postgres 18's uuidv7() could fill them.
-- Enum values match the constants in packages/shared.

-- =============================================================================
-- Enums
-- =============================================================================

CREATE TYPE project_role AS ENUM ('admin', 'member', 'viewer');

CREATE TYPE methodology AS ENUM ('scrum', 'kanban');

CREATE TYPE sprint_state AS ENUM ('planned', 'active', 'closed');

-- Epics and features plan the timeline; stories, bugs and tasks are the work (ISSUE_TYPES).
CREATE TYPE work_item_type AS ENUM ('epic', 'feature', 'story', 'bug', 'task');

-- WORK_ITEM_STATUSES.
CREATE TYPE work_item_status AS ENUM ('todo', 'in_progress', 'in_review', 'blocked', 'done');

-- ISSUE_PRIORITIES.
CREATE TYPE priority AS ENUM ('highest', 'high', 'medium', 'low', 'lowest');

-- Stored once, from the source item's side. The target reads the inverse:
-- precedes → preceded_by / succeeded_by, causes → caused_by. Parent and child are work_items.parent_id.
-- Related has no direction, so it's stored with the smaller id as from_id and each pair is saved once.
CREATE TYPE work_item_link_kind AS ENUM ('related', 'precedes', 'causes');

-- TIME_OFF_TYPES.
CREATE TYPE time_off_type AS ENUM ('vacation', 'sick', 'half', 'other');

CREATE TYPE activity_action AS ENUM (
  'created', 'updated', 'status_changed', 'assigned', 'sprint_changed',
  'commented', 'linked', 'attached', 'deleted'
);

CREATE TYPE notification_type AS ENUM (
  'assigned', 'mentioned', 'commented', 'status_changed', 'sprint_starting', 'sprint_ending'
);

CREATE TYPE push_platform AS ENUM ('ios', 'android', 'web');

-- =============================================================================
-- Projects
-- =============================================================================

CREATE TABLE projects (
  id UUID,
  organization_id UUID NOT NULL,
  -- Prefix of item keys, e.g. "PAY" in PAY-1482.
  key VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  methodology methodology NOT NULL DEFAULT 'scrum',
  -- The number the next work item takes. Claim it with UPDATE … RETURNING so keys never repeat.
  next_item_number INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  archived_at TIMESTAMPTZ,
  PRIMARY KEY (id),
CONSTRAINT fk_projects_organization FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX idx_projects_org_key ON projects (organization_id, key);

-- Someone on a project's team. Title and estimates drive the Team page's capacity.
CREATE TABLE project_members (
  project_id UUID NOT NULL,
  user_id UUID NOT NULL,
  role project_role NOT NULL DEFAULT 'member',
  -- Job title shown on the team, e.g. "Backend engineer".
  title VARCHAR(255),
  -- Takes story points. Design and QA don't, so they have days but no point capacity.
  estimates BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (project_id, user_id),
CONSTRAINT fk_project_members_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_project_members_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX idx_project_members_user_id ON project_members (user_id);

CREATE TABLE project_settings (
  id UUID,
  project_id UUID NOT NULL,
  sprint_duration INTEGER DEFAULT 14,
  sprint_starts_on INTEGER DEFAULT 1,
  start_sprint_automatically BOOLEAN NOT NULL DEFAULT true,
  carry_over_incomplete_work BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
CONSTRAINT fk_project_settings_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX idx_project_settings_project_id ON project_settings (project_id);

-- Non-working days on the project's calendar, on top of weekends.
CREATE TABLE holidays (
  id UUID,
  project_id UUID NOT NULL,
  date DATE NOT NULL,
  name VARCHAR(255) NOT NULL,
  PRIMARY KEY (id),
CONSTRAINT fk_holidays_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX idx_holidays_project_date ON holidays (project_id, date);

-- =============================================================================
-- Sprints and capacity
-- =============================================================================

CREATE TABLE sprints (
  id UUID,
  project_id UUID NOT NULL,
  name VARCHAR(255) NOT NULL,
  goal TEXT,
  -- First and last day, both included.
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  -- One active sprint per project (a partial unique index below).
  state sprint_state NOT NULL DEFAULT 'planned',
  started_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  capacity DECIMAL(4, 1) DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
CONSTRAINT fk_sprints_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT chk_sprints_dates CHECK (end_date >= start_date)
);
CREATE UNIQUE INDEX idx_sprints_one_active_per_project ON sprints (project_id) WHERE state = 'active';
CREATE INDEX idx_sprints_project_start_date ON sprints (project_id, start_date);

-- Days a member's availability was changed by hand for a sprint (meetings, support rota,
-- part-time), on top of working days minus time off. Halves allowed.
CREATE TABLE sprint_capacities (
  sprint_id UUID NOT NULL,
  user_id UUID NOT NULL,
  adjustment_days DECIMAL(4, 1) NOT NULL,
  PRIMARY KEY (sprint_id, user_id),
CONSTRAINT fk_sprint_capacities_sprint FOREIGN KEY (sprint_id) REFERENCES sprints (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_sprint_capacities_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Someone's days off, across every project in the organization.
CREATE TABLE time_offs (
  id UUID,
  organization_id UUID NOT NULL,
  user_id UUID NOT NULL,
  type time_off_type NOT NULL,
  -- First and last day, both included. A half day starts and ends on the same day.
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
CONSTRAINT fk_time_offs_organization FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_time_offs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT chk_time_offs_dates CHECK (end_date >= start_date),
-- A half day covers one day only.
CONSTRAINT chk_time_offs_half CHECK (type <> 'half' OR start_date = end_date)
);
CREATE INDEX idx_time_offs_org_dates ON time_offs (organization_id, start_date, end_date);
CREATE INDEX idx_time_offs_user_start_date ON time_offs (user_id, start_date);

-- =============================================================================
-- Work items
-- =============================================================================

CREATE TABLE work_items (
  id UUID,
  project_id UUID NOT NULL,
  -- With the project key it makes the item's key, e.g. PAY-1482.
  number INTEGER NOT NULL,
  type work_item_type NOT NULL,
  title TEXT NOT NULL,
  -- Tiptap JSON document.
  description JSONB NOT NULL DEFAULT '{"type":"doc"}',
  -- Given · When · Then: [{ given, when, outcome }].
  criteria JSONB NOT NULL DEFAULT '[]',
  status work_item_status NOT NULL DEFAULT 'todo',
  -- Epics and features at risk show as "warning" on the timeline.
  at_risk BOOLEAN NOT NULL DEFAULT false,
  priority priority NOT NULL DEFAULT 'medium',
  points INTEGER,
  tags TEXT[] NOT NULL DEFAULT '{}',
  start_date DATE,
  target_date DATE,
  -- Null while the item sits in the backlog.
  sprint_id UUID,
  -- Order within its sprint or the backlog, as a fractional index. "C" collation so it sorts byte by byte.
  rank TEXT COLLATE "C" NOT NULL,
  -- Epic → feature → story/bug/task → task.
  parent_id UUID,
  assignee_id UUID,
  reporter_id UUID,
  -- When it last moved to done; feeds the burndown and velocity.
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMPTZ,
  PRIMARY KEY (id),
CONSTRAINT fk_work_items_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_work_items_sprint FOREIGN KEY (sprint_id) REFERENCES sprints (id) ON DELETE SET NULL ON UPDATE CASCADE,
CONSTRAINT fk_work_items_parent FOREIGN KEY (parent_id) REFERENCES work_items (id) ON DELETE SET NULL ON UPDATE CASCADE,
CONSTRAINT fk_work_items_assignee FOREIGN KEY (assignee_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
CONSTRAINT fk_work_items_reporter FOREIGN KEY (reporter_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
CONSTRAINT chk_work_items_dates CHECK (target_date IS NULL OR start_date IS NULL OR target_date >= start_date),
-- Story points go up to 34 (see workItemSchema).
CONSTRAINT chk_work_items_points CHECK (points BETWEEN 0 AND 34),
CONSTRAINT chk_work_items_parent CHECK (parent_id <> id)
);
CREATE UNIQUE INDEX idx_work_items_project_number ON work_items (project_id, number);
CREATE INDEX idx_work_items_project_sprint_rank ON work_items (project_id, sprint_id, rank);
CREATE INDEX idx_work_items_project_type_start_date ON work_items (project_id, type, start_date);
CREATE INDEX idx_work_items_assignee_status ON work_items (assignee_id, status);
CREATE INDEX idx_work_items_parent_id ON work_items (parent_id);

CREATE TABLE work_item_links (
  id UUID,
  from_id UUID NOT NULL,
  to_id UUID NOT NULL,
  kind work_item_link_kind NOT NULL,
  created_by_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
CONSTRAINT fk_work_item_links_from FOREIGN KEY (from_id) REFERENCES work_items (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_work_item_links_to FOREIGN KEY (to_id) REFERENCES work_items (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_work_item_links_created_by FOREIGN KEY (created_by_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
CONSTRAINT chk_work_item_links_self CHECK (from_id <> to_id),
-- A related link has no direction: store it once, with the smaller id as from_id.
CONSTRAINT chk_work_item_links_related_ordered CHECK (kind <> 'related' OR from_id < to_id)
);
CREATE UNIQUE INDEX idx_work_item_links_from_to_kind ON work_item_links (from_id, to_id, kind);
CREATE INDEX idx_work_item_links_to_id ON work_item_links (to_id);

CREATE TABLE comments (
  id UUID,
  work_item_id UUID NOT NULL,
  author_id UUID,
  -- Tiptap JSON document.
  body JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  edited_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  PRIMARY KEY (id),
CONSTRAINT fk_comments_work_item FOREIGN KEY (work_item_id) REFERENCES work_items (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_comments_author FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX idx_comments_work_item_created_at ON comments (work_item_id, created_at);

-- Files are uploaded before the item is saved, so an attachment starts without a work item.
-- Unclaimed uploads older than a day can be swept.
CREATE TABLE attachments (
  id UUID,
  work_item_id UUID,
  uploaded_by_id UUID,
  file_name VARCHAR(255) NOT NULL,
  -- Where the object lives in storage.
  storage_key VARCHAR(255) NOT NULL,
  mime_type VARCHAR(255) NOT NULL,
  size_bytes INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
CONSTRAINT fk_attachments_work_item FOREIGN KEY (work_item_id) REFERENCES work_items (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_attachments_uploaded_by FOREIGN KEY (uploaded_by_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX idx_attachments_storage_key ON attachments (storage_key);
CREATE INDEX idx_attachments_work_item_id ON attachments (work_item_id);

-- =============================================================================
-- Activity and notifications
-- =============================================================================

-- Recent activity on the dashboard and an item's history. `data` holds what the line shows,
-- e.g. { from: "in_progress", to: "in_review" } or { commentId, quote }.
CREATE TABLE activities (
  id UUID,
  project_id UUID NOT NULL,
  work_item_id UUID,
  actor_id UUID,
  action activity_action NOT NULL,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
CONSTRAINT fk_activities_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_activities_work_item FOREIGN KEY (work_item_id) REFERENCES work_items (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_activities_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX idx_activities_project_created_at ON activities (project_id, created_at DESC);
CREATE INDEX idx_activities_work_item_created_at ON activities (work_item_id, created_at);

-- The header's bell. The text is written from the type and what it points at.
CREATE TABLE notifications (
  id UUID,
  user_id UUID NOT NULL,
  actor_id UUID,
  type notification_type NOT NULL,
  work_item_id UUID,
  sprint_id UUID,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_notifications_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
CONSTRAINT fk_notifications_work_item FOREIGN KEY (work_item_id) REFERENCES work_items (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_notifications_sprint FOREIGN KEY (sprint_id) REFERENCES sprints (id) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX idx_notifications_user_created_at ON notifications (user_id, created_at DESC);

-- A device or browser that receives the bell's notifications as pushes through FCM. `fid` is its
-- Firebase Installation ID. A device that signs in as someone else moves to them, so it's unique.
-- FCM reports a device it no longer knows when sending, and that row is deleted then.
CREATE TABLE push_devices (
  id UUID,
  user_id UUID NOT NULL,
  fid VARCHAR(255) NOT NULL,
  platform push_platform NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Last registered. The apps register on every launch, so stale devices show here.
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
CONSTRAINT fk_push_devices_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX idx_push_devices_fid ON push_devices (fid);
CREATE INDEX idx_push_devices_user_id ON push_devices (user_id);

-- =============================================================================
-- Preferences
-- =============================================================================

CREATE TABLE user_preferences (
  id UUID,
  user_id UUID NOT NULL,
  project_id UUID NOT NULL,
  widgets TEXT[] NOT NULL DEFAULT '{}',
  theme VARCHAR(255) NOT NULL DEFAULT 'light',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
CONSTRAINT fk_user_preferences_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT fk_user_preferences_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX idx_user_preferences_user_project ON user_preferences (user_id, project_id);
