import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface Product { id: string; name: string; category: string; price: number; qty: number; min: number; }

const KEY = 'stockpilot';
const p = (id: string, name: string, category: string, price: number, qty: number, min: number): Product =>
  ({ id, name, category, price, qty, min });
const SAMPLE = [
  p('1', 'Wireless Mouse', 'Electronics', 599, 42, 10),
  p('2', 'Mechanical Keyboard', 'Electronics', 2499, 6, 8),
  p('3', 'Notebook A5', 'Stationery', 80, 150, 30),
  p('4', 'Office Chair', 'Furniture', 5499, 0, 3),
];

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private state = new BehaviorSubject<Product[]>(this.load());
  products$ = this.state.asObservable();

  constructor() {
    // keeps other open tabs in sync
    addEventListener('storage', e => { if (e.key === KEY) this.state.next(this.load()); });
  }

  save(item: Product) {
    const list = this.state.value;
    this.commit(list.some(x => x.id === item.id)
      ? list.map(x => (x.id === item.id ? item : x))
      : [...list, item]);
  }
  remove(id: string) { this.commit(this.state.value.filter(x => x.id !== id)); }

  private commit(list: Product[]) {
    this.state.next(list);
    localStorage.setItem(KEY, JSON.stringify(list));
  }
  private load(): Product[] {
    try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? SAMPLE; }
    catch { return SAMPLE; }
  }
}
