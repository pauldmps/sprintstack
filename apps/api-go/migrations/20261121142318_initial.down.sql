-- reverse: create index "idx_work_item_links_to_id" to table: "work_item_links"
DROP INDEX "idx_work_item_links_to_id";
-- reverse: create index "idx_work_item_links_from_to_kind" to table: "work_item_links"
DROP INDEX "idx_work_item_links_from_to_kind";
-- reverse: create "work_item_links" table
DROP TABLE "work_item_links";
-- reverse: create index "idx_user_preferences_user_project" to table: "user_preferences"
DROP INDEX "idx_user_preferences_user_project";
-- reverse: create "user_preferences" table
DROP TABLE "user_preferences";
-- reverse: create index "idx_two_factors_user_id" to table: "two_factors"
DROP INDEX "idx_two_factors_user_id";
-- reverse: create "two_factors" table
DROP TABLE "two_factors";
-- reverse: create index "idx_time_offs_user_start_date" to table: "time_offs"
DROP INDEX "idx_time_offs_user_start_date";
-- reverse: create index "idx_time_offs_org_dates" to table: "time_offs"
DROP INDEX "idx_time_offs_org_dates";
-- reverse: create "time_offs" table
DROP TABLE "time_offs";
-- reverse: create "sprint_capacities" table
DROP TABLE "sprint_capacities";
-- reverse: create index "idx_sessions_user_id" to table: "sessions"
DROP INDEX "idx_sessions_user_id";
-- reverse: create index "idx_sessions_token" to table: "sessions"
DROP INDEX "idx_sessions_token";
-- reverse: create index "idx_sessions_active_organization" to table: "sessions"
DROP INDEX "idx_sessions_active_organization";
-- reverse: create "sessions" table
DROP TABLE "sessions";
-- reverse: create index "idx_push_devices_user_id" to table: "push_devices"
DROP INDEX "idx_push_devices_user_id";
-- reverse: create index "idx_push_devices_fid" to table: "push_devices"
DROP INDEX "idx_push_devices_fid";
-- reverse: create "push_devices" table
DROP TABLE "push_devices";
-- reverse: create index "idx_project_settings_project_id" to table: "project_settings"
DROP INDEX "idx_project_settings_project_id";
-- reverse: create "project_settings" table
DROP TABLE "project_settings";
-- reverse: create index "idx_project_members_user_id" to table: "project_members"
DROP INDEX "idx_project_members_user_id";
-- reverse: create "project_members" table
DROP TABLE "project_members";
-- reverse: create index "idx_passkeys_user_id" to table: "passkeys"
DROP INDEX "idx_passkeys_user_id";
-- reverse: create index "idx_passkeys_credential_id" to table: "passkeys"
DROP INDEX "idx_passkeys_credential_id";
-- reverse: create "passkeys" table
DROP TABLE "passkeys";
-- reverse: create index "idx_organization_member_roles_member_role" to table: "organization_member_roles"
DROP INDEX "idx_organization_member_roles_member_role";
-- reverse: create "organization_member_roles" table
DROP TABLE "organization_member_roles";
-- reverse: create index "idx_organization_members_org_user" to table: "organization_members"
DROP INDEX "idx_organization_members_org_user";
-- reverse: create "organization_members" table
DROP TABLE "organization_members";
-- reverse: create index "idx_organization_invitations_token" to table: "organization_invitations"
DROP INDEX "idx_organization_invitations_token";
-- reverse: create index "idx_organization_invitations_org" to table: "organization_invitations"
DROP INDEX "idx_organization_invitations_org";
-- reverse: create index "idx_organization_invitations_email" to table: "organization_invitations"
DROP INDEX "idx_organization_invitations_email";
-- reverse: create "organization_invitations" table
DROP TABLE "organization_invitations";
-- reverse: create index "idx_notifications_user_created_at" to table: "notifications"
DROP INDEX "idx_notifications_user_created_at";
-- reverse: create "notifications" table
DROP TABLE "notifications";
-- reverse: create index "idx_holidays_project_date" to table: "holidays"
DROP INDEX "idx_holidays_project_date";
-- reverse: create "holidays" table
DROP TABLE "holidays";
-- reverse: create index "idx_comments_work_item_created_at" to table: "comments"
DROP INDEX "idx_comments_work_item_created_at";
-- reverse: create "comments" table
DROP TABLE "comments";
-- reverse: create index "idx_attachments_work_item_id" to table: "attachments"
DROP INDEX "idx_attachments_work_item_id";
-- reverse: create index "idx_attachments_storage_key" to table: "attachments"
DROP INDEX "idx_attachments_storage_key";
-- reverse: create "attachments" table
DROP TABLE "attachments";
-- reverse: create index "idx_activities_work_item_created_at" to table: "activities"
DROP INDEX "idx_activities_work_item_created_at";
-- reverse: create index "idx_activities_project_created_at" to table: "activities"
DROP INDEX "idx_activities_project_created_at";
-- reverse: create "activities" table
DROP TABLE "activities";
-- reverse: create index "idx_work_items_project_type_start_date" to table: "work_items"
DROP INDEX "idx_work_items_project_type_start_date";
-- reverse: create index "idx_work_items_project_sprint_rank" to table: "work_items"
DROP INDEX "idx_work_items_project_sprint_rank";
-- reverse: create index "idx_work_items_project_number" to table: "work_items"
DROP INDEX "idx_work_items_project_number";
-- reverse: create index "idx_work_items_parent_id" to table: "work_items"
DROP INDEX "idx_work_items_parent_id";
-- reverse: create index "idx_work_items_assignee_status" to table: "work_items"
DROP INDEX "idx_work_items_assignee_status";
-- reverse: create "work_items" table
DROP TABLE "work_items";
-- reverse: create index "idx_sprints_project_start_date" to table: "sprints"
DROP INDEX "idx_sprints_project_start_date";
-- reverse: create index "idx_sprints_one_active_per_project" to table: "sprints"
DROP INDEX "idx_sprints_one_active_per_project";
-- reverse: create "sprints" table
DROP TABLE "sprints";
-- reverse: create index "idx_projects_org_key" to table: "projects"
DROP INDEX "idx_projects_org_key";
-- reverse: create "projects" table
DROP TABLE "projects";
-- reverse: create index "idx_organizations_slug" to table: "organizations"
DROP INDEX "idx_organizations_slug";
-- reverse: create "organizations" table
DROP TABLE "organizations";
-- reverse: create index "idx_accounts_user_id_provider" to table: "accounts"
DROP INDEX "idx_accounts_user_id_provider";
-- reverse: create index "idx_accounts_provider_provider_account_id" to table: "accounts"
DROP INDEX "idx_accounts_provider_provider_account_id";
-- reverse: create "accounts" table
DROP TABLE "accounts";
-- reverse: create index "idx_verifications_value" to table: "verifications"
DROP INDEX "idx_verifications_value";
-- reverse: create index "idx_verifications_subject" to table: "verifications"
DROP INDEX "idx_verifications_subject";
-- reverse: create "verifications" table
DROP TABLE "verifications";
-- reverse: create index "idx_users_email" to table: "users"
DROP INDEX "idx_users_email";
-- reverse: create "users" table
DROP TABLE "users";
-- reverse: create index "idx_rate_limits_key" to table: "rate_limits"
DROP INDEX "idx_rate_limits_key";
-- reverse: create "rate_limits" table
DROP TABLE "rate_limits";
-- reverse: create enum type "push_platform"
DROP TYPE "push_platform";
-- reverse: create enum type "notification_type"
DROP TYPE "notification_type";
-- reverse: create enum type "activity_action"
DROP TYPE "activity_action";
-- reverse: create enum type "time_off_type"
DROP TYPE "time_off_type";
-- reverse: create enum type "work_item_link_kind"
DROP TYPE "work_item_link_kind";
-- reverse: create enum type "priority"
DROP TYPE "priority";
-- reverse: create enum type "work_item_status"
DROP TYPE "work_item_status";
-- reverse: create enum type "work_item_type"
DROP TYPE "work_item_type";
-- reverse: create enum type "sprint_state"
DROP TYPE "sprint_state";
-- reverse: create enum type "methodology"
DROP TYPE "methodology";
-- reverse: create enum type "project_role"
DROP TYPE "project_role";
