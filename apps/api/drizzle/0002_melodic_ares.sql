CREATE TABLE "service_types" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint DEFAULT nextval('sync_version_seq') NOT NULL,
	"name" varchar(40) NOT NULL,
	"base_type" "event_type",
	"bus_required" boolean NOT NULL,
	"swap_bus" boolean NOT NULL,
	"route" boolean NOT NULL,
	"colleague" boolean NOT NULL,
	"location" boolean NOT NULL,
	"removed" boolean NOT NULL
);
--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "service_type_id" uuid;--> statement-breakpoint
ALTER TABLE "service_types" ADD CONSTRAINT "service_types_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "service_types_user_version_idx" ON "service_types" USING btree ("user_id","server_version");