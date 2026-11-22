# Atlas writes every migration. The desired state is Limen's tables (generated into schema/limen
# by `make db-limen`) plus the app's (schema.sql). `make db-diff name=…` writes the difference to
# migrations/ in golang-migrate's format, so `make db-migrate` applies it.

locals {
  # Limen's generated migrations, in order (the names start with a timestamp). The up files
  # describe the schema; the down files are ignored.
  limen = [for f in fileset("schema/limen/*.up.sql") : "file://${f}"]
}

env "local" {
  # Limen's tables first: the app's foreign keys point at users and organizations.
  src = concat(local.limen, ["file://schema.sql"])
  url = getenv("DATABASE_URL")
  # An empty database Atlas replays everything into to work out the diff. Atlas clears it on
  # every run, so never point it at a database whose data matters.
  dev = getenv("ATLAS_DEV_URL")

  migration {
    dir    = "file://migrations"
    format = golang-migrate
  }

  format {
    migrate {
      diff = "{{ sql . \"  \" }}"
    }
  }
}
