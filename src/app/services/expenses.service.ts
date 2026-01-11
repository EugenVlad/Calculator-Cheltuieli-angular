// src/app/services/expenses.service.ts

import { Injectable } from '@angular/core';
import { Expense } from '../models/expense.model';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ExpensesService {
  
  private expensesSubject = new BehaviorSubject<Expense[]>([]);
  public expenses$: Observable<Expense[]> = this.expensesSubject.asObservable();
  
  private STORAGE_KEY = 'expense_manager_data';

  constructor() {
    this.loadExpenses(); 
  }

  // Logica de interacțiune cu localStorage
  private loadExpenses(): void {
    const savedData = localStorage.getItem(this.STORAGE_KEY);
    if (savedData) {
      this.expensesSubject.next(JSON.parse(savedData));
    }
  }

  private saveExpenses(expenses: Expense[]): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(expenses));
  }

  // Metoda de Adăugare (Create)
  addExpense(expense: Expense): void {
    expense.id = Date.now().toString();
    const updatedExpenses = [expense, ...this.expensesSubject.value];

    this.expensesSubject.next(updatedExpenses);
    this.saveExpenses(updatedExpenses);
  }

  // Metoda de Ștergere (Delete)
  deleteExpense(id: string): void {
    const updatedExpenses = this.expensesSubject.value.filter(exp => exp.id !== id);

    this.expensesSubject.next(updatedExpenses);
    this.saveExpenses(updatedExpenses);
  }
}