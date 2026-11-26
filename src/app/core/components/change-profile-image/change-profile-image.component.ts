// core/components/change-profile-image/change-profile-image.component.ts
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
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';

// Angular Material
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

// Bibliotecas Externas
import { ImageCroppedEvent, ImageCropperComponent, LoadedImage } from 'ngx-image-cropper';

// Core & Services
import { ApiResponse } from '../../models/api-response.model';
import { MessageService } from '../../services/message.service';
import { ProfileService } from '../../services/profile.service';

interface ChangeProfileImageForm {
  id: FormControl<number | string>;
  image: FormControl<string | null>;
}

@Component({
  selector: 'app-change-profile-image',
  standalone: true,
  imports: [
    FormsModule,
    ImageCropperComponent,
    MatButtonModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
  ],
  templateUrl: './change-profile-image.component.html',
  styleUrl: './change-profile-image.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangeProfileImageComponent implements OnInit {
  // ==========================================
  // Injeção de Dependências
  // ==========================================
  protected readonly data = inject(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly profileService = inject(ProfileService);
  private readonly messageService = inject(MessageService);
  private readonly dialogRef = inject(MatDialogRef<ChangeProfileImageComponent>);
  private readonly destroyRef = inject(DestroyRef);

  // ==========================================
  // Propriedades e Estado Reativo
  // ==========================================
  protected changeProfileImageForm!: FormGroup<ChangeProfileImageForm>;
  protected readonly isSubmitting = signal<boolean>(false);
  protected readonly imageChangedEvent = this.data?.event;

  // ==========================================
  // Ciclo de Vida (Hooks)
  // ==========================================
  ngOnInit(): void {
    this.initForm();
  }

  // ==========================================
  // Métodos Acessíveis pelo Template (Protected)
  // ==========================================
  protected imageCropped(event: ImageCroppedEvent): void {
    if (event.base64) {
      this.changeProfileImageForm.patchValue({
        image: event.base64,
      });
      this.changeProfileImageForm.markAsDirty();
    }
  }

  protected imageLoaded(_image: LoadedImage): void {
    // Hook mantido para compatibilidade com o template
  }

  protected cropperReady(): void {
    // Hook mantido para compatibilidade com o template
  }

  protected loadImageFailed(): void {
    this.messageService.showMessage('Falha ao carregar a imagem selecionada.');
  }

  protected onSubmit(): void {
    if (this.changeProfileImageForm.invalid) {
      this.changeProfileImageForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.changeProfileImageForm.disable({ emitEvent: false });

    this.profileService
      .changeProfileImage(this.changeProfileImageForm.getRawValue())
      .pipe(
        finalize(() => {
          this.isSubmitting.set(false);
          this.changeProfileImageForm.enable({ emitEvent: false });
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response: ApiResponse) => {
          this.messageService.showMessage(
            response?.message || 'Imagem do perfil atualizada com sucesso!'
          );
          const newImageBase64 = this.changeProfileImageForm.controls.image.value;
          this.dialogRef.close(newImageBase64);
        },
        error: (err) => {
          const fallbackError = 'Erro ao atualizar a imagem do perfil.';
          this.messageService.showMessage(err?.error?.message || fallbackError);
        },
      });
  }

  // ==========================================
  // Métodos Privados / Auxiliares
  // ==========================================
  private initForm(): void {
    this.changeProfileImageForm = this.fb.group<ChangeProfileImageForm>({
      id: this.fb.control(this.data?.user?.id ?? '', [Validators.required]),
      image: this.fb.control<string | null>(null, [Validators.required]),
    });
  }
}