// src/app/components/expense-form/expense-form.component.ts

import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common'; 
import { ExpensesService } from '../../services/expenses.service'; 
import { Expense } from '../../models/expense.model'; 

@Component({
  selector: 'app-expense-form',
  standalone: true,
  imports: [
    ReactiveFormsModule, // ESENȚIAL pentru formular
    CommonModule
  ],
  templateUrl: './expense-form.component.html',
})
export class ExpenseFormComponent {
  expenseForm: FormGroup;
  categories: string[] = ['Alimente', 'Transport', 'Utilități', 'Divertisment', 'Altele'];

  constructor(private fb: FormBuilder, private expensesService: ExpensesService) {
    this.expenseForm = this.fb.group({
      description: ['', Validators.required],
      amount: [null, [Validators.required, Validators.min(0.01)]],
      category: [this.categories[0], Validators.required],
      date: [new Date().toISOString().split('T')[0], Validators.required],
    });
  }

  onSubmit(): void {
    if (this.expenseForm.valid) {
      const newExpense: Expense = this.expenseForm.value as Expense;
      this.expensesService.addExpense(newExpense);
      this.expenseForm.reset({
        category: this.categories[0], 
        date: new Date().toISOString().split('T')[0],
      });
    }
  }
}