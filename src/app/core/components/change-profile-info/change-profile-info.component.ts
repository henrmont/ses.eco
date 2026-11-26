// core/components/change-profile-info/change-profile-info.component.ts
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';

// Angular Material
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

// Core & Services
import { ApiResponse } from '../../models/api-response.model';
import { MessageService } from '../../services/message.service';
import { ProfileService } from '../../services/profile.service';

interface ErrorMessage {
  type: string;
  message: string;
}

interface ChangeProfileInfoForm {
  id: FormControl<number | string>;
  name: FormControl<string>;
}

@Component({
  selector: 'app-change-profile-info',
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
  ],
  templateUrl: './change-profile-info.component.html',
  styleUrl: './change-profile-info.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangeProfileInfoComponent implements OnInit {
  // ==========================================
  // Injeção de Dependências
  // ==========================================
  protected readonly data = inject(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly profileService = inject(ProfileService);
  private readonly messageService = inject(MessageService);
  private readonly dialogRef = inject(MatDialogRef<ChangeProfileInfoComponent>);
  private readonly destroyRef = inject(DestroyRef);

  // ==========================================
  // Propriedades e Estado Reativo
  // ==========================================
  protected changeProfileInfoForm!: FormGroup<ChangeProfileInfoForm>;
  protected readonly isSubmitting = signal<boolean>(false);

  protected readonly errorMessages: Record<string, ErrorMessage[]> = {
    name: [
      { type: 'required', message: 'O nome é obrigatório.' },
    ],
  };

  // ==========================================
  // Ciclo de Vida (Hooks)
  // ==========================================
  ngOnInit(): void {
    this.initForm();
  }

  // ==========================================
  // Métodos Acessíveis pelo Template (Protected)
  // ==========================================
  protected onSubmit(): void {
    const userId = this.data?.user?.id;

    if (!userId) {
      this.messageService.showMessage('Identificador de usuário inválido.');
      return;
    }

    if (this.changeProfileInfoForm.invalid) {
      this.changeProfileInfoForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.changeProfileInfoForm.disable({ emitEvent: false });

    this.profileService
      .changeProfileInfo(this.changeProfileInfoForm.getRawValue())
      .pipe(
        finalize(() => {
          this.isSubmitting.set(false);
          this.changeProfileInfoForm.enable({ emitEvent: false });
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response: ApiResponse) => {
          this.messageService.showMessage(
            response?.message || 'Informações do perfil atualizadas com sucesso!'
          );
          this.dialogRef.close({ value: this.changeProfileInfoForm.controls.name.value });
        },
        error: (err) => {
          const fallbackError = 'Erro ao atualizar as informações do perfil.';
          this.messageService.showMessage(err?.error?.message || fallbackError);
        },
      });
  }

  // ==========================================
  // Métodos Privados / Auxiliares
  // ==========================================
  private initForm(): void {
    const user = this.data?.user;

    this.changeProfileInfoForm = this.fb.group<ChangeProfileInfoForm>({
      id: this.fb.control(user?.id ?? '', [Validators.required]),
      name: this.fb.control(user?.name ?? '', [Validators.required]),
    });
  }
}