ALTER TABLE "Notification" RENAME COLUMN "customerId" TO "recipientId";
ALTER TABLE "Notification" RENAME CONSTRAINT "Notification_customerId_fkey" TO "Notification_recipientId_fkey";
