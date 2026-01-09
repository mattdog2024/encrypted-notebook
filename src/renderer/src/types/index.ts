export interface Note {
  id: string;
  title: string;
  content: string;
  categoryId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Tag {
  id: string;
  name: string;
  createdAt: Date;
}

export interface Category {
  id: string;
  name: string;
  createdAt: Date;
}

export interface ClassificationResult {
  suggestedCategory: Category | null;
  suggestedTags: Tag[];
  confidence: number;
}
