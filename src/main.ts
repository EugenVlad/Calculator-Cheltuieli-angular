// src/main.ts (COD CORECTAT)

import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config'; // <-- Import corect pentru configurație

// ATENȚIE: Clasa Componentei tale principale se numește "App" (din app.ts).
// O importăm și îi dăm aliasul AppComponent pentru a o putea folosi.
import { App as AppComponent } from './app/app'; 

// Importul Serviciului:
import { ExpensesService } from './app/services/expenses.service'; 


bootstrapApplication(AppComponent, {
  // Configurația corectă este în appConfig, nu în "app"
  ...appConfig, 
  providers: [
    // Păstrează providerii existenți din app.config.ts
    ...(appConfig.providers || []), 
    
    // Injecția Serviciului (Rezoluția erorii "No suitable injection token")
    ExpensesService 
  ]
})
.catch(err => console.error(err));