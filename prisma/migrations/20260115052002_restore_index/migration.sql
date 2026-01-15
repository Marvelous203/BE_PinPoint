-- CreateIndex
CREATE INDEX "checkin_location_idx" ON "CheckIn" USING GIST ("location");
