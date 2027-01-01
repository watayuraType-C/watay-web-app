-- CreateTable
CREATE TABLE "otoshidama2027_quiz_solved" (
    "seat" TEXT NOT NULL,
    "question_no" INTEGER NOT NULL,
    "solved_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otoshidama2027_quiz_solved_pkey" PRIMARY KEY ("seat","question_no")
);
