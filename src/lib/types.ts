export type CourseCategory = "perso" | "annales";

export interface Folder {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

export interface Course {
  id: string;
  user_id: string;
  title: string;
  year: string | null;
  source: string | null;
  category: CourseCategory;
  folder_id: string | null;
  file_path: string | null;
  content: string | null;
  created_at: string;
}

export interface Chapter {
  id: string;
  course_id: string;
  user_id: string;
  title: string;
  order_index: number;
  start_chunk: number;
  end_chunk: number;
  key_points: string[];
  created_at: string;
}

export interface Flashcard {
  id: string;
  course_id: string;
  chapter_id: string | null;
  user_id: string;
  question: string;
  answer: string;
  cross_validated: boolean;
  created_at: string;
}

export interface Qcm {
  id: string;
  course_id: string;
  chapter_id: string | null;
  user_id: string;
  question: string;
  options: string[];
  correct_indices: number[];
  explanation: string | null;
  cross_validated: boolean;
  created_at: string;
}

export interface SummarySection {
  heading: string;
  content: string;
  key_points: string[];
}

export interface Summary {
  id: string;
  course_id: string;
  chapter_id: string | null;
  user_id: string;
  intro: string;
  sections: SummarySection[];
  must_remember: string[];
  created_at: string;
}

export type GenerateType = "flashcards" | "qcm" | "summary";
