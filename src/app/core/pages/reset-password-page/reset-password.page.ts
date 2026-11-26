import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ResetPasswordComponent } from '../../components/reset-password/reset-password.component';

@Component({
  selector: 'app-reset-password-page',
  standalone: true,
  imports: [ResetPasswordComponent],
  templateUrl: './reset-password.page.html',
  styleUrl: './reset-password.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResetPasswordPage {

}
