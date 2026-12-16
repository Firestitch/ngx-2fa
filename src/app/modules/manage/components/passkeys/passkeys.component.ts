import { ChangeDetectionStrategy, Component, DestroyRef, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { CdkScrollable } from '@angular/cdk/scrolling';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

import { FsDialogModule } from '@firestitch/dialog';
import { FsMessage } from '@firestitch/message';

import { EMPTY } from 'rxjs';
import { catchError, finalize, tap } from 'rxjs/operators';

import { VerificationMethodType } from '../../../../enums/verification-method-type.enum';
import { VerificationMethodsComponent } from '../../../verification-methods/components/verification-methods/verification-methods.component';
import { TwoFactorManageService } from '../../services';


/**
 * The account's passkeys: one is added from the browser's prompt, and each
 * is made the default or deleted from the list.
 */
@Component({
  templateUrl: './passkeys.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    FsDialogModule,
    MatDialogTitle,
    CdkScrollable,
    MatDialogContent,
    VerificationMethodsComponent,
    MatDialogActions,
    MatButton,
    MatProgressSpinner,
    MatDialogClose,
  ],
})
export class PasskeysComponent {

  @ViewChild(VerificationMethodsComponent)
  public verificationMethods: VerificationMethodsComponent;

  public twoFactorManageService: TwoFactorManageService;
  public VerificationMethodType = VerificationMethodType;
  public busy = signal(false);

  private _data = inject(MAT_DIALOG_DATA);
  private _dialogRef = inject<MatDialogRef<PasskeysComponent>>(MatDialogRef);
  private _message = inject(FsMessage);
  private _destroyRef = inject(DestroyRef);

  constructor() {
    this._init();
  }

  public add(): void {
    if (this.busy()) {
      return;
    }

    this.busy.set(true);

    this.twoFactorManageService.addPasskey$()
      .pipe(
        tap(() => {
          this._message.success('Added passkey');
          this.verificationMethods.reload();
        }),
        // Already said: the browser's refusal by addPasskey$(), a failed request by the app's API error handler
        catchError(() => EMPTY),
        finalize(() => {
          this.busy.set(false);
        }),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();
  }

  public deleted(): void {
    this._message.success('Deleted passkey');

    if(!this.twoFactorManageService.hasVerificationMethod(VerificationMethodType.Passkey)) {
      this._dialogRef.close();
    }
  }

  private _init(): void {
    this.twoFactorManageService = this._data.twoFactorManageService;
  }

}
