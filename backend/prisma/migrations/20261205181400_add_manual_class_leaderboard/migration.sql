CREATE TABLE "ZebricekTrid" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "rows" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ZebricekTrid_pkey" PRIMARY KEY ("id")
);
