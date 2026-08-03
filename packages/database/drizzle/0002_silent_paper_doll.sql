DROP INDEX "notification_targets_novu_subscriber_id_idx";--> statement-breakpoint
ALTER TABLE "notification_targets" ADD COLUMN "web_push_subscription" jsonb;--> statement-breakpoint
ALTER TABLE "notification_targets" DROP COLUMN "novu_subscriber_id";
