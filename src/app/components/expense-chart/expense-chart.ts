import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData, ChartType } from 'chart.js';
import { ExpensesService } from '../../services/expenses.service';
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

@Component({
  selector: 'app-expense-chart',
  standalone: true,
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './expense-chart.html',
  styleUrls: ['./expense-chart.css']
})
export class ExpenseChartComponent implements OnInit {
  // 1. Definim culorile separat pentru a le putea accesa ușor în HTML
  public chartColors: string[] = ['#FFD700', '#00529B', '#808080', '#FF6384', '#4BC0C0'];

  // 2. Opțiunile graficului (Repară eroarea 'doughnutChartOptions is undefined')
  public doughnutChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false } // O ascundem pe cea implicită pentru că am făcut noi una personalizată
    }
  };

  public doughnutChartLabels: string[] = [];
  public doughnutChartData: ChartData<'doughnut'> = {
    labels: [],
    datasets: [{
      data: [],
      backgroundColor: this.chartColors,
      hoverBackgroundColor: this.chartColors,
      borderWidth: 2
    }]
  };
  
  public doughnutChartType: ChartType = 'doughnut';
  totalAmount: number = 0;
  categoryStats: any[] = [];

  constructor(private expenseService: ExpensesService) {}

  ngOnInit() {
    // Folosim variabila corectă identificată anterior: expenses$
    this.expenseService.expenses$.subscribe(expenses => {
      this.processData(expenses);
    });
  }

  private processData(expenses: any[]) {
    const totals: { [key: string]: number } = {};
    this.totalAmount = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  
    expenses.forEach(exp => {
      totals[exp.category] = (totals[exp.category] || 0) + exp.amount;
    });
  
    this.doughnutChartLabels = Object.keys(totals);
    
    // REPARĂ ASTA: Creăm un obiect nou pentru a forța graficul să se deseneze
    this.doughnutChartData = {
      labels: this.doughnutChartLabels,
      datasets: [{
        data: Object.values(totals),
        backgroundColor: this.chartColors,
        hoverBackgroundColor: this.chartColors,
        borderWidth: 2
      }]
    };
  
    this.categoryStats = this.doughnutChartLabels.map((label, index) => {
      const value = Object.values(totals)[index];
      const percentage = this.totalAmount > 0 ? ((value / this.totalAmount) * 100).toFixed(2) : 0;
      return { label, value, percentage };
    });
  }
}