import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, EventEmitter, Input, Output, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlContainer, NgForm, FormsModule } from '@angular/forms';


import { FsDialog } from '@firestitch/dialog';
import { FsMessage } from '@firestitch/message';

import { Observable } from 'rxjs';
import { filter, finalize, switchMap, tap } from 'rxjs/operators';

import { VerificationMethodType } from '../../../../enums/verification-method-type.enum';
import { IFsPasskeyRequestOptions } from '../../../../interfaces';
import { IFsVerificationMethod } from '../../../../interfaces/verification-method.interface';
import { Fs2faVerificationCodeComponent } from '../2fa-verification-code/2fa-verification-code.component';
import { Fs2faVerificationMethodsComponent } from '../2fa-verification-methods/2fa-verification-methods.component';
import { Fs2faVerificationPasskeyComponent } from '../2fa-verification-passkey/2fa-verification-passkey.component';
import { MatCheckbox } from '@angular/material/checkbox';
import { FsFormModule } from '@firestitch/form';
import { FsPhoneModule } from '@firestitch/phone';


@Component({
    selector: 'fs-2fa-verification',
    templateUrl: './2fa-verification.component.html',
    styleUrls: ['./2fa-verification.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
    standalone: true,
    imports: [
        Fs2faVerificationCodeComponent,
        Fs2faVerificationPasskeyComponent,
        MatCheckbox,
        FormsModule,
        FsFormModule,
        FsPhoneModule,
    ],
})
export class Fs2faVerificationComponent implements AfterViewInit {

  @ViewChild(Fs2faVerificationCodeComponent)
  public verificationCodeComponent: Fs2faVerificationCodeComponent;

  // Kept in a signal, as another method may be chosen here (showVerificationMethods())
  @Input()
  public set verificationMethod(verificationMethod: IFsVerificationMethod) {
    this._verificationMethod.set(verificationMethod);
  }

  public get verificationMethod(): IFsVerificationMethod {
    return this._verificationMethod();
  }

  @Input()
  public resend: () => Observable<void>;

  @Input()
  public showTrustedDevice = true;

  @Input()
  public trustDevice = true;

  @Input()
  public codeLength;

  @Input()
  public trustDays;

  // Kept in a signal, as it is cleared here when the code is resent or another method chosen
  @Input()
  public set code(code) {
    this._code.set(code);
  }

  public get code() {
    return this._code();
  }

  @Input()
  public formatRecipient = false;

  @Input()
  public getVerificationMethods: () => Observable<IFsVerificationMethod[]>;

  @Input()
  public selectVerificationMethod: (verificationMethod: IFsVerificationMethod) => Observable<IFsVerificationMethod>;

  @Output()
  public verified = new EventEmitter<unknown>();

  @Output()
  public codeChange = new EventEmitter<unknown>();

  @Output()
  public codeCompleted = new EventEmitter<unknown>();

  @Output()
  public trustDeviceChange = new EventEmitter<boolean>();

  public VerificationMethodType = VerificationMethodType;

  private _verificationMethod = signal<IFsVerificationMethod>(null);
  private _code = signal(null);
  private _dialog = inject(FsDialog);
  private _message = inject(FsMessage);
  private _destroyRef = inject(DestroyRef);

  public get recipient(): string {
    if(this.verificationMethod.type === VerificationMethodType.Email) {
      return this.verificationMethod.email;
    }

    if(this.verificationMethod.type === VerificationMethodType.Sms) {
      return this.verificationMethod.phoneNumber;
    }
  }

  // A passkey's challenge is sent with it: the browser's request options
  public get passkeyRequestOptions(): IFsPasskeyRequestOptions {
    return this.verificationMethod.publicKey as IFsPasskeyRequestOptions;
  }

  public codeChanged(code): void {
    this.code = code;
    this.codeChange.emit(this.code);
  }

  public codeComplete(code): void {
    this.code = code;
    this.codeCompleted.emit(this.code);
  }

  // A passkey's answer is the whole code at once: it is changed and complete
  public passkeyAnswered(credential: string): void {
    this.codeChanged(credential);
    this.codeComplete(credential);
  }

  public ngAfterViewInit(): void {
    this.verificationCodeComponent?.focus();
  }

  public resendCode(): Observable<any> {
    return this.resend()
      .pipe(
        tap(() => {
          this.code = '';
          this._message.success('Resent Code');
        }),
        finalize(() => {
          this.verificationCodeComponent?.focus();
        }),
      );
  }

  public showVerificationMethods(): void {
    this.getVerificationMethods()
      .pipe(
        switchMap((verificationMethods) => {
          return this._dialog.open(
            Fs2faVerificationMethodsComponent,
            {
              data: {
                verificationMethod: this.verificationMethod,
                verificationMethods,
                selectVerificationMethod: this.selectVerificationMethod,
              },
              minWidth: null,
            },
          )
            .afterClosed()
            .pipe(
              filter((verificationMethod) => !!verificationMethod),
            );
        }),
        tap((verificationMethod) => {
          this.verificationMethod = verificationMethod;
          this.code = '';

          setTimeout(() => {
            this.verificationCodeComponent?.focus();
          });
        }),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();
  }

}
