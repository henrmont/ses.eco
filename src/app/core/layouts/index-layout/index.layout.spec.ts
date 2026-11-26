// src/app/core/layouts/index-layout/index.layout.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { IndexLayout } from './index.layout';

describe('IndexLayout', () => {
  let component: IndexLayout;
  let fixture: ComponentFixture<IndexLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IndexLayout],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(IndexLayout);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement).toBeTruthy();
  });
});