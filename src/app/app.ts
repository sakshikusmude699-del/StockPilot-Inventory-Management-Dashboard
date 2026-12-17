import { Component, inject } from '@angular/core';
import { AsyncPipe, DecimalPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { combineLatest, map, startWith } from 'rxjs';
import { InventoryService, Product } from './inventory.service';
import { ProductDialog } from './product-dialog';

@Component({
  selector: 'app-root',
  imports: [AsyncPipe, DecimalPipe, ReactiveFormsModule, MatButtonModule, MatInputModule, MatSelectModule],
  template: `
  @if (vm$ | async; as vm) {
    <header>
      <h1>📦 StockPilot</h1>
      <span>
        <button mat-button (click)="toggleTheme()">🌓 Theme</button>
        <button mat-button (click)="exportCsv(vm.rows)">Export CSV</button>
        <button mat-flat-button (click)="edit()">+ Add product</button>
      </span>
    </header>

    <section class="cards">
      <div><small>Products</small><b>{{ vm.all.length }}</b></div>
      <div><small>Stock value</small><b>₹{{ vm.value | number:'1.0-0':'en-IN' }}</b></div>
      <div class="warn"><small>Low stock</small><b>{{ vm.low }}</b></div>
      <div class="bad"><small>Out of stock</small><b>{{ vm.out }}</b></div>
    </section>

    <section class="panel">
      <h3>Value by category</h3>
      @for (c of vm.byCategory; track c.name) {
        <div class="bar"><span>{{ c.name }}</span><i><em [style.width.%]="c.pct"></em></i><span>₹{{ c.value | number:'1.0-0':'en-IN' }}</span></div>
      }
    </section>

    <section class="filters">
      <mat-form-field><mat-label>Search</mat-label><input matInput [formControl]="search"></mat-form-field>
      <mat-form-field><mat-label>Category</mat-label>
        <mat-select [formControl]="category">
          <mat-option value="">All</mat-option>
          @for (c of vm.byCategory; track c.name) { <mat-option [value]="c.name">{{ c.name }}</mat-option> }
        </mat-select>
      </mat-form-field>
      <mat-form-field><mat-label>Sort by</mat-label>
        <mat-select [formControl]="sort">
          <mat-option value="name">Name</mat-option>
          <mat-option value="qty">Quantity</mat-option>
          <mat-option value="price">Price</mat-option>
        </mat-select>
      </mat-form-field>
    </section>

    <section class="panel table">
      <table>
        <tr><th>Product</th><th>Category</th><th>Price</th><th>Quantity</th><th>Status</th><th></th></tr>
        @for (p of vm.rows; track p.id) {
          <tr>
            <td>{{ p.name }}</td><td>{{ p.category }}</td><td>₹{{ p.price | number:'1.0-2':'en-IN' }}</td>
            <td>
              <button mat-button aria-label="Decrease" [disabled]="!p.qty" (click)="adjust(p, -1)">−</button>
              {{ p.qty }}
              <button mat-button aria-label="Increase" (click)="adjust(p, 1)">+</button>
            </td>
            <td [class]="!p.qty ? 'bad' : p.qty <= p.min ? 'warn' : 'ok'">{{ !p.qty ? 'Out of stock' : p.qty <= p.min ? 'Low' : 'In stock' }}</td>
            <td><button mat-button (click)="edit(p)">Edit</button><button mat-button (click)="remove(p)">Delete</button></td>
          </tr>
        } @empty { <tr><td colspan="6">No products found.</td></tr> }
      </table>
    </section>
  }`,
})
export class App {
  private store = inject(InventoryService);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);
  search = new FormControl('', { nonNullable: true });
  category = new FormControl('', { nonNullable: true });
  sort = new FormControl<'name' | 'qty' | 'price'>('name', { nonNullable: true });

  vm$ = combineLatest([
    this.store.products$,
    this.search.valueChanges.pipe(startWith('')),
    this.category.valueChanges.pipe(startWith('')),
    this.sort.valueChanges.pipe(startWith('name' as const)),
  ]).pipe(map(([all, q, cat, sort]) => {
    const value = all.reduce((s, p) => s + p.price * p.qty, 0);
    const totals = new Map<string, number>();
    all.forEach(p => totals.set(p.category, (totals.get(p.category) ?? 0) + p.price * p.qty));
    return {
      all, value,
      low: all.filter(p => p.qty > 0 && p.qty <= p.min).length,
      out: all.filter(p => !p.qty).length,
      byCategory: [...totals].map(([name, v]) => ({ name, value: v, pct: value ? (v / value) * 100 : 0 })),
      rows: all
        .filter(p => p.name.toLowerCase().includes(q.trim().toLowerCase()) && (!cat || p.category === cat))
        .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : a[sort] - b[sort]),
    };
  }));

  constructor() {
    document.body.classList.toggle('dark', localStorage.getItem('theme') === 'dark');
  }
  toggleTheme() {
    localStorage.setItem('theme', document.body.classList.toggle('dark') ? 'dark' : 'light');
  }
  edit(p?: Product) {
    this.dialog.open(ProductDialog, { data: p ?? null, width: '420px' })
      .afterClosed().subscribe(r => { if (r) this.store.save(r); });
  }
  adjust(p: Product, by: number) { this.store.save({ ...p, qty: p.qty + by }); }
  remove(p: Product) {
    this.store.remove(p.id);
    this.snack.open(`${p.name} deleted`, 'Undo', { duration: 5000 })
      .onAction().subscribe(() => this.store.save(p));
  }
  exportCsv(rows: Product[]) {
    const cell = (v: unknown) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const csv = [['Name', 'Category', 'Price', 'Quantity'], ...rows.map(p => [p.name, p.category, p.price, p.qty])]
      .map(r => r.map(cell).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    a.download = 'inventory.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }
}
