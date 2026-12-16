import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { MatButton } from '@angular/material/button';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

import { FsMessage, MessageMode } from '@firestitch/message';

import { EMPTY } from 'rxjs';
import { catchError, finalize, tap } from 'rxjs/operators';

import { IFsPasskeyRequestOptions } from '../../../../interfaces';
import { PasskeyService } from '../../../../services';


/**
 * The passkey step: the person signs the challenge with one of their
 * passkeys, and the browser's credential is answered as the code.
 */
@Component({
  selector: 'fs-2fa-verification-passkey',
  templateUrl: './2fa-verification-passkey.component.html',
  styleUrls: ['./2fa-verification-passkey.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    MatButton,
    MatProgressSpinner,
  ],
})
export class Fs2faVerificationPasskeyComponent {

  public publicKey = input.required<IFsPasskeyRequestOptions>();
  public answered = output<string>();
  public busy = signal(false);

  private _passkeyService = inject(PasskeyService);
  private _message = inject(FsMessage);
  private _destroyRef = inject(DestroyRef);

  public usePasskey(): void {
    if (this.busy()) {
      return;
    }

    this.busy.set(true);

    this._passkeyService.get(this.publicKey())
      .pipe(
        tap((credential) => {
          this.answered.emit(credential);
        }),
        catchError((error: Error) => {
          this._message.error(error.message, { mode: MessageMode.Toast });

          return EMPTY;
        }),
        finalize(() => {
          this.busy.set(false);
        }),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();
  }

}
