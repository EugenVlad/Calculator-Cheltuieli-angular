// src/app/app.ts (Modifică acest fișier)

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

// Corectează Căile de import: Elimină "/" de la început și folosește un singur punct "."
import { ExpenseFormComponent } from './components/expense-form/expense-form.component';
import { ExpenseListComponent } from './components/expense-list/expense-list.component';
import { StatisticsBudgetComponent } from './components/statistics-budget/statistics-budget.component';
import { ExpenseChartComponent } from './components/expense-chart/expense-chart';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    ExpenseFormComponent,
    ExpenseListComponent,
    StatisticsBudgetComponent,
    ExpenseChartComponent
  ],
  templateUrl: './app.html', 
  styleUrls: ['./app.css']
})
export class App {
  title = 'Gestionarul Meu de Cheltuieli';
}