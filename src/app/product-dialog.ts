import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { Product } from './inventory.service';

@Component({
  selector: 'app-product-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Edit' : 'Add' }} product</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="fields">
        <mat-form-field><mat-label>Name</mat-label><input matInput formControlName="name"></mat-form-field>
        <mat-form-field><mat-label>Category</mat-label><input matInput formControlName="category"></mat-form-field>
        <mat-form-field><mat-label>Price (₹)</mat-label><input matInput type="number" formControlName="price"></mat-form-field>
        <mat-form-field><mat-label>Quantity</mat-label><input matInput type="number" formControlName="qty"></mat-form-field>
        <mat-form-field><mat-label>Low-stock level</mat-label><input matInput type="number" formControlName="min"></mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button [disabled]="form.invalid">Save</button>
      </mat-dialog-actions>
    </form>`,
  styles: `.fields { display: flex; flex-direction: column; }`,
})
export class ProductDialog {
  data = inject<Product | null>(MAT_DIALOG_DATA);
  private ref = inject(MatDialogRef<ProductDialog>);
  private fb = inject(FormBuilder).nonNullable;
  private count = [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)];
  form = this.fb.group({
    name: [this.data?.name ?? '', [Validators.required, Validators.pattern(/\S/)]],
    category: [this.data?.category ?? '', [Validators.required, Validators.pattern(/\S/)]],
    price: [this.data?.price ?? 0, [Validators.required, Validators.min(0)]],
    qty: [this.data?.qty ?? 0, this.count],
    min: [this.data?.min ?? 5, this.count],
  });

  submit() {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.ref.close({ ...v, name: v.name.trim(), category: v.category.trim(), id: this.data?.id ?? crypto.randomUUID() });
  }
}
