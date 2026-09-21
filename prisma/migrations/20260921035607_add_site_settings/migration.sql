-- CreateTable
CREATE TABLE "SiteSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSetting_pkey" PRIMARY KEY ("key")
);

-- Row Level Security (ver nota en la migracion de grupos).
ALTER TABLE "SiteSetting" ENABLE ROW LEVEL SECURITY;
