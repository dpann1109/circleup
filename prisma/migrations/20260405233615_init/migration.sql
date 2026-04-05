-- CreateEnum
CREATE TYPE "Frequency" AS ENUM ('weekly', 'biweekly', 'monthly', 'quarterly', 'annual');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('phone', 'text', 'email', 'zoom', 'coffee', 'meal', 'walk', 'hike', 'golf', 'simulator', 'couples_dinner', 'group_event');

-- CreateEnum
CREATE TYPE "ImportSource" AS ENUM ('iphone', 'yahoo', 'outlook', 'manual');

-- CreateEnum
CREATE TYPE "ContactStatus" AS ENUM ('active', 'archived');

-- CreateEnum
CREATE TYPE "MessageStatus" AS ENUM ('draft', 'approved', 'sent');

-- CreateEnum
CREATE TYPE "Direction" AS ENUM ('inbound', 'outbound');

-- CreateEnum
CREATE TYPE "CoupleInviteMode" AS ENUM ('one', 'both');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('planning', 'confirmed', 'completed', 'cancelled');

-- CreateTable
CREATE TABLE "Contact" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "frequency" "Frequency",
    "interactionTypes" TEXT[],
    "activityTags" TEXT[],
    "notes" TEXT,
    "lastContactDate" TIMESTAMP(3),
    "priorityFlag" BOOLEAN NOT NULL DEFAULT false,
    "snoozedUntil" TIMESTAMP(3),
    "outreachPaused" BOOLEAN NOT NULL DEFAULT false,
    "spouseId" TEXT,
    "source" "ImportSource" NOT NULL DEFAULT 'manual',
    "status" "ContactStatus" NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Interaction" (
    "id" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "type" "ActivityType" NOT NULL,
    "notes" TEXT,
    "outcome" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Interaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "date" TIMESTAMP(3),
    "time" TEXT,
    "location" TEXT,
    "attendeeIds" TEXT[],
    "coupleInviteMode" "CoupleInviteMode" NOT NULL DEFAULT 'one',
    "status" "EventStatus" NOT NULL DEFAULT 'planning',
    "pollLink" TEXT,
    "reminderSent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "direction" "Direction" NOT NULL DEFAULT 'outbound',
    "content" TEXT NOT NULL,
    "aiDraftContext" JSONB,
    "status" "MessageStatus" NOT NULL DEFAULT 'draft',
    "approvedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "queueSize" INTEGER NOT NULL DEFAULT 7,
    "notificationDay" TEXT NOT NULL DEFAULT 'monday',
    "notificationTime" TEXT NOT NULL DEFAULT '07:00',
    "yahooCalendarToken" TEXT,
    "mailToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- AddForeignKey
ALTER TABLE "Contact" ADD CONSTRAINT "Contact_spouseId_fkey" FOREIGN KEY ("spouseId") REFERENCES "Contact"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Interaction" ADD CONSTRAINT "Interaction_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;
