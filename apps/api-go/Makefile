# apps/api-go/Makefile
include .env
export

.PHONY: dev build schema db-limen db-diff db-migrate db-rollback

dev:
	air

build:
	go build -o bin/api ./cmd

schema:            ## start once so limen writes .limen/schemas.json
	timeout 5 go run ./cmd || true

# Limen compares its schemas with the database and writes SQL for what's missing into
# schema/limen. That's part of Atlas's desired state, not applied directly, so run
# db-migrate first or Limen writes tables that already exist.
db-limen: schema
	go tool limen generate migrations --driver postgres --dsn "$(DATABASE_URL)" --output schema/limen

# Atlas writes the difference between schema/limen + schema.sql and migrations/ as a new
# migration. Install the CLI with `brew install ariga/tap/atlas`; its Go module is no longer
# published, so `go run` would get a 2023 build. Needs ATLAS_DEV_URL in .env.
db-diff:
	$(if $(name),,$(error name is required, e.g. make db-diff name=add_projects))
	atlas migrate diff $(name) --env local

# `go tool` can't pass build tags, and migrate only compiles DB drivers in via tags.
# `go run` on the same package still uses the version pinned in go.mod.
MIGRATE := go run -tags postgres github.com/golang-migrate/migrate/v4/cmd/migrate

db-migrate:
	$(MIGRATE) -path migrations -database "$(DATABASE_URL)" up

db-rollback:
	$(MIGRATE) -path migrations -database "$(DATABASE_URL)" down 1
