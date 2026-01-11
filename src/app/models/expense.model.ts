// src/app/models/expense.model.ts
export interface Expense {
    id: string;             // ID unic
    description: string;    // Descrierea cheltuielii
    amount: number;         // Suma cheltuită
    category: string;       // Categoria
    date: string;           // Data cheltuielii
  }