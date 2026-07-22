import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { AddBillComponent } from './add-bill.component';
import { SidebarComponent } from '../navbar/navbar.component';

describe('AddBillComponent', () => {
  let component: AddBillComponent;
  let fixture: ComponentFixture<AddBillComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [AddBillComponent, SidebarComponent],
      imports: [ReactiveFormsModule, RouterTestingModule, HttpClientTestingModule],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AddBillComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start invalid until required fields are provided', () => {
    expect(component.billForm.valid).toBe(false);
    component.billForm.patchValue({ name: 'Rent', payee: 'Landlord', amount: 1200 });
    expect(component.billForm.valid).toBe(true);
  });
});
