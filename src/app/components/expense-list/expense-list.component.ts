// src/app/components/expense-list/expense-list.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common'; // Pentru *ngFor, *ngIf, pipes
import { FormsModule } from '@angular/forms'; // Pentru filtre (dacă le adăugăm)
import { ExpensesService } from '../../services/expenses.service';
import { Expense } from '../../models/expense.model';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators'; // Pentru calculul sumei totale

@Component({
  selector: 'app-expense-list',
  standalone: true,
  imports: [
    CommonModule,  
    FormsModule, 
  ],
  templateUrl: './expense-list.component.html',
  styleUrls: ['./expense-list.component.css']
})
export class ExpenseListComponent implements OnInit {
  
  // Variabile reactive care primesc date din Service
  expenses$!: Observable<Expense[]>;
  totalAmount$!: Observable<number>;

  constructor(public expensesService: ExpensesService) {
    // 1. Abonarea la fluxul de cheltuieli
    this.expenses$ = this.expensesService.expenses$;
    
    // 2. Calculul sumei totale (se recalculează automat la fiecare schimbare)
    this.totalAmount$ = this.expensesService.expenses$
      .pipe(
        map(expenses => 
          expenses.reduce((sum, expense) => sum + expense.amount, 0)
        )
      );
  }

  ngOnInit(): void {}

  // Metoda de ștergere
  onDelete(id: string): void {
    if (confirm('Ești sigur că vrei să ștergi această cheltuială?')) {
      this.expensesService.deleteExpense(id);
    }
  }
}