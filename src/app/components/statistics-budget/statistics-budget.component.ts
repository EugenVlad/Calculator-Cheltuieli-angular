import { Component, OnInit, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ExpensesService } from '../../services/expenses.service';
import { Observable, combineLatest, BehaviorSubject } from 'rxjs';
import { map } from 'rxjs/operators';
import { FormsModule } from '@angular/forms';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData, ChartType, Chart } from 'chart.js';
import { take } from 'rxjs/operators';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';



interface CategoryStat {
  category: string;
  total: number;
  percentage: number;
}

@Component({
  selector: 'app-statistics-budget',
  standalone: true,
  imports: [CommonModule, FormsModule, BaseChartDirective],
  templateUrl: './statistics-budget.component.html',
  styleUrls: ['./statistics-budget.component.css']
})
export class StatisticsBudgetComponent implements OnInit {
  @ViewChild(BaseChartDirective) chart?: BaseChartDirective;

    
  public months = [
    'Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie', 
    'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'
  ];
  public selectedMonth: number = new Date().getMonth(); // Luna curentă (0-11)
  private totalAmountSubject = new BehaviorSubject<number>(0);
  // Sus, unde sunt variabilele
  
    
  public budgetWarning: string | null = null;
  private categoriesStatsSubject = new BehaviorSubject<any[]>([]);
  public categoriesStats$ = this.categoriesStatsSubject.asObservable();

  private budgetStatusSubject = new BehaviorSubject<{remaining: number, exceeded: boolean}>({remaining: 0, exceeded: false});
  public budgetStatus$ = this.budgetStatusSubject.asObservable();

  

  onMonthChange(): void {
    // 1. Apelăm funcția pe care o ai deja pentru a încărca bugetul și venitul lunii noi
    this.loadMonthlyData();
    
    
    // 2. Cerem cheltuielile de la serviciu pentru a recalcula graficele și sumele totale
    this.expensesService.expenses$.pipe(take(1)).subscribe(expenses => {
      // Aceasta va filtra cheltuielile folosind noua valoare din 'this.selectedMonth'
      this.updateDataByMonth(expenses);
    });

     
  }

  exportToPDF(): void {
    const doc = new jsPDF();
    const luna = this.months[this.selectedMonth];
    
    doc.text(`Raport Cheltuieli - Luna ${luna} 2026`, 14, 20);
    doc.text(`Total Cheltuit: ${this.totalAmountSubject.value} RON`, 14, 30);
  
    const data = this.categoriesStatsSubject.value.map(s => [
      s.category, 
      `${s.total} RON`, 
      `${s.percentage.toFixed(2)}%`
    ]);
  
    autoTable(doc, {
      head: [['Categorie', 'Suma', 'Procent']],
      body: data,
      startY: 40
    });
  
    doc.save(`Raport_Cheltuieli_${luna}.pdf`);
  }
  updateDataByMonth(allExpenses: any[]): void {
    // 1. FILTRARE (Rămâne neschimbată)
    const filtered = allExpenses.filter(exp => {
      const d = new Date(exp.date);
      return d.getMonth() === Number(this.selectedMonth);
    });
  
    // 2. CALCUL SUMĂ TOTALĂ
    const totalForMonth = filtered.reduce((acc, curr) => acc + curr.amount, 0);
    this.totalAmountSubject.next(totalForMonth);
  
    // 3. ACTUALIZARE STATISTICI CATEGORII
    const grouped = filtered.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
      return acc;
    }, {} as { [key: string]: number });
  
    // --- COMPLETARE: Calculăm procentul raportat la TOTALUL LUNII ---
    // Dacă vrei ca barele să arate cât din bugetul total al lunii reprezintă categoria, 
    // schimbăm 'totalForMonth' cu 'this.currentBudgetValue' mai jos
    const statsArray = Object.keys(grouped).map(cat => {
      const categoryTotal = grouped[cat];
      // LOGICĂ NOUĂ: Calculăm procentul în funcție de suma cheltuită în această lună
      const percentage = totalForMonth > 0 ? (categoryTotal / totalForMonth) * 100 : 0;
      
      return {
        category: cat,
        total: categoryTotal,
        percentage: percentage
      };
    });
  
    // Notificăm interfața cu noile date (Spread operator pentru a forța refresh-ul)
    console.log(`Update UI pentru luna ${this.selectedMonth}:`, statsArray);
    this.categoriesStatsSubject.next([...statsArray]);
  
    // 4. UPDATE DONUT CHART (Codul tău, neschimbat)
    this.donutChartData = {
      labels: Object.keys(grouped),
      datasets: [{
        label: 'Cheltuieli',
        data: Object.values(grouped),
        backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'],
        hoverOffset: 4
      }]
    };
  
    // 5. UPDATE LINE CHART (Codul tău, neschimbat)
    const daysInMonth = new Date(2026, Number(this.selectedMonth) + 1, 0).getDate();
    const dailySums = new Array(daysInMonth).fill(0);
    filtered.forEach(exp => {
      const day = new Date(exp.date).getDate();
      if (day <= daysInMonth) dailySums[day - 1] += exp.amount;
    });
    let cumulative = 0;
    const cumulativeData = dailySums.map(s => { cumulative += s; return cumulative; });
    this.lineChartData = {
      labels: Array.from({ length: daysInMonth }, (_, i) => i + 1),
      datasets: [{ ...this.lineChartData.datasets[0], data: cumulativeData }]
    };
  
    // 6. UPDATE STATUS BUGET
    const remaining = this.currentBudgetValue - totalForMonth;
    this.budgetStatusSubject.next({
      remaining: remaining,
      exceeded: remaining < 0
    });
  
    // 7. FORȚĂM REDESENAREA
    if (this.chart) {
      this.chart.update();
    }

   // În interiorul updateDataByMonth, la sfârșit

  
if (totalForMonth > this.currentBudgetValue) {
  this.budgetWarning = "⚠️ AI DEPĂȘIT BUGETUL!";
} else if (totalForMonth > this.currentBudgetValue * 0.8) {
  this.budgetWarning = "⚡ Atenție: Ai consumat peste 80% din buget!";
} else {
  this.budgetWarning = null;
}

this.cdr.detectChanges();
console.log('Status alerta pe ecran:', this.budgetWarning);

// Foarte important pentru Angular: forțează verificarea

  }
  // 1. Adaugă în clasă variabilele pentru Venit (în loc de buget simplu)
 public incomeValue: number = 0;
 private incomeSubject = new BehaviorSubject<number>(0);
 public income$ = this.incomeSubject.asObservable();

 // 2. Configurația pentru Graficul de Evoluție (Line Chart)
 public lineChartData: ChartConfiguration['data'] = {
  datasets: [
    {
      data: [], // Aici vor merge sumele cumulate pe zile
      label: 'Evoluție Cheltuieli',
      borderColor: '#0d6efd',
      backgroundColor: 'rgba(13, 110, 253, 0.1)',
      fill: true,
      tension: 0.4 // Face linia curbată ca în Revolut
    }
  ],
  labels: [] // Zilele lunii (1, 2, 3...)

   
};

public lineChartOptions: ChartConfiguration['options'] = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    y: { display: false }, // Ascundem axele pentru aspect curat
    x: { grid: { display: false } }
  }
};

  // 1. Variabile de stare și Buget
  private readonly BUDGET_KEY = 'monthly_budget_value';
  public currentBudgetValue: number = 15000;
  
  private budgetSubject!: BehaviorSubject<number>;
  public budget$!: Observable<number>;

  // 2. Configurare Grafic
  public donutChartType: ChartType = 'doughnut';
  public donutChartData: ChartData<'doughnut'> = {
    labels: [],
    datasets: [{
      data: [],
      backgroundColor: ['#E85A4F', '#F49F0A', '#A8E6CF', '#FFD3B5', '#8E9AAF', '#C4B7CB'],
      hoverBackgroundColor: ['#FF6B6B', '#FFC107', '#D1FFD9', '#FFEBCC', '#B0BECD', '#DED1E0']
    }]
  };

  public donutChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    }
  };

  // 3. Observable-uri pentru calcule
  totalAmount$!: Observable<number>;
 


  constructor(
    public expensesService: ExpensesService,
    private cdr: ChangeDetectorRef 
  ) {
    // Încărcăm bugetul din memorie chiar în momentul creării componentei
    const saved = localStorage.getItem(this.BUDGET_KEY);
    this.currentBudgetValue = saved ? parseFloat(saved) : 15000;
  
    this.budgetSubject = new BehaviorSubject<number>(this.currentBudgetValue);
    this.budget$ = this.budgetSubject.asObservable();
  }

  getCategoryColor(index: number): string {
    const bg = this.donutChartData.datasets[0].backgroundColor;
    // Verificăm dacă este un array de stringuri
    if (Array.isArray(bg)) {
        return bg[index] || '#ccc';
    }
    return '#ccc';
}

  ngOnInit(): void {
    // 1. Calcul Sumă Totală (codul tău existent)
    this.totalAmount$ = this.expensesService.expenses$.pipe(
      map(expenses => {
        const filtered = expenses.filter(exp => new Date(exp.date).getMonth() === Number(this.selectedMonth));
       return filtered.reduce((sum, exp) => sum + exp.amount, 0);
      })
    );



      
    // 2. Calcul Stare Buget (codul tău existent)
    this.budgetStatus$ = combineLatest([this.totalAmount$, this.budget$]).pipe(
      map(([total, budget]) => ({
        exceeded: total > budget,
        remaining: budget - total
      }))
    );

    // 3. Calcul Statistici Categorii (Necesar pentru grafic)
    // Acum lista de categorii va asculta DOAR de ce trimite updateDataByMonth
    this.categoriesStats$ = this.categoriesStatsSubject.asObservable();

    this.categoriesStats$.subscribe(stats => {
      console.log('Date noi primite pentru grafic:', stats);
    
      // Creăm un obiect de date NOU de la zero pentru a forța Chart.js să se reseteze
      if (stats && stats.length > 0) {
        this.donutChartData = {
          labels: stats.map(s => s.category),
          datasets: [{
            data: stats.map(s => s.total),
            backgroundColor: ['#E85A4F', '#F49F0A', '#A8E6CF', '#FFD3B5', '#8E9AAF', '#C4B7CB'],
            hoverBackgroundColor: ['#FF6B6B', '#FFC107', '#D1FFD9', '#FFEBCC', '#B0BECD', '#DED1E0']
          }]
        };
      } else {
        this.donutChartData = {
          labels: ['Fără date'],
          datasets: [{
            data: [1],
            backgroundColor: ['#eee']
          }]
        };
      }
    
      // Forțăm update-ul manual după ce Angular a apucat să randeze noul obiect în canvas
      setTimeout(() => {
        if (this.chart) {
          this.chart.update();
        }
      }, 150); // Am mărit puțin timpul la 150ms pentru siguranță la refresh
    });

    this.expensesService.expenses$.subscribe(expenses => {
      // 1. FILTRARE (O singură dată)
      const filteredExpenses = expenses.filter(exp => 
        new Date(exp.date).getMonth() === Number(this.selectedMonth)
      );
    
      // 2. ACTUALIZARE DATE (Buget, Venit și restul calculelor din funcția separată)
      this.loadMonthlyData();
      this.updateDataByMonth(expenses); // Trimitem cheltuielile brute, funcția le va filtra intern
    
      // 3. LOGICA PENTRU LINE CHART (Revolut)
      const daysInMonth = new Date(2026, Number(this.selectedMonth) + 1, 0).getDate();
      const dailyData = new Array(daysInMonth).fill(0);
      
      filteredExpenses.forEach(exp => {
        const day = new Date(exp.date).getDate();
        if (day <= daysInMonth) dailyData[day - 1] += exp.amount;
      });
    
      let cumulative = 0;
      const cumulativeValues = dailyData.map(val => {
        cumulative += val;
        return cumulative;
      });
    
      // 4. ACTUALIZARE DONUT CHART
      const grouped = filteredExpenses.reduce((acc, exp) => {
        acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
        return acc;
      }, {} as { [key: string]: number });
    
      // 5. REFRESH OBIECTE GRAFICE (Imuabilitate pentru Angular)
      this.lineChartData = {
        ...this.lineChartData,
        labels: Array.from({ length: daysInMonth }, (_, i) => i + 1),
        datasets: [{ ...this.lineChartData.datasets[0], data: cumulativeValues }]
      };
    
      this.donutChartData = {
        ...this.donutChartData,
        labels: Object.keys(grouped),
        datasets: [{ ...this.donutChartData.datasets[0], data: Object.values(grouped) }]
      };
    
      // 6. UPDATE VIZUAL FINAL
      setTimeout(() => this.chart?.update(), 50);
    });
}
  


// Modifică funcția existentă în .ts
onSaveBudget(value: number): void {
  this.currentBudgetValue = value;
  // Salvăm folosind o cheie unică pentru fiecare lună (ex: budget_month_1)
  localStorage.setItem(`budget_month_${this.selectedMonth}`, value.toString());
  
  // Notificăm interfața pentru calculele de "Rămas"
  this.budgetSubject.next(value);
}

// Creează această funcție nouă pentru a citi datele
loadMonthlyData(): void {
  // 1. Încarcă Bugetul lunii selectate
  const savedBudget = localStorage.getItem(`budget_month_${this.selectedMonth}`);
  this.currentBudgetValue = savedBudget ? parseFloat(savedBudget) : 0;
  this.budgetSubject.next(this.currentBudgetValue);

  // 2. Încarcă Venitul lunii selectate (Stil Revolut)
  const savedIncome = localStorage.getItem(`income_month_${this.selectedMonth}`);
  this.incomeValue = savedIncome ? parseFloat(savedIncome) : 0;
  this.incomeSubject.next(this.incomeValue);
}

// 2. Funcția care încarcă bugetul când schimbi luna
loadBudgetForSelectedMonth(): void {
  const savedBudget = localStorage.getItem(`budget_month_${this.selectedMonth}`);
  
  if (savedBudget) {
    this.currentBudgetValue = parseFloat(savedBudget);
  } else {
    // Dacă nu avem buget setat pentru luna asta, punem o valoare default (ex: 0 sau 5000)
    this.currentBudgetValue = 0; 
  }
  
  // Trimitem valoarea către restul componentelor
  this.budgetSubject.next(this.currentBudgetValue);
}



addIncome(): void {
  const amount = prompt(`Introdu venitul pentru luna ${this.months[this.selectedMonth]}:`);
  
  if (amount && !isNaN(parseFloat(amount))) {
    // 1. Calculăm noul venit pentru luna curentă
    const newVal = this.incomeValue + parseFloat(amount);
    this.incomeValue = newVal;
    
    // 2. Notificăm interfața (ca să se schimbe cifra în cardul de sus)
    this.incomeSubject.next(this.incomeValue);
    
    // 3. Salvăm în localStorage specific pentru LUNA selectată
    localStorage.setItem(`income_month_${this.selectedMonth}`, newVal.toString());

    // 4. Actualizăm statusul bugetului ca să se recalculeze fluxul net imediat
    this.expensesService.expenses$.pipe(take(1)).subscribe(expenses => {
      this.updateDataByMonth(expenses);
    });
  }
}
}