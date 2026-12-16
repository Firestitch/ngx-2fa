import { Injectable } from '@angular/core';

import { defer, Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { IFsPasskeyCreationOptions, IFsPasskeyCredentialDescriptor, IFsPasskeyRequestOptions } from '../interfaces';


/**
 * The browser's side of a passkey: it makes one from the server's creation
 * options, and signs the server's challenge with one. The server's options
 * and the browser's answer are JSON, their binary values base64url; the
 * answer is what the server verifies as the code.
 */
@Injectable({
  providedIn: 'root',
})
export class PasskeyService {

  public get isSupported(): boolean {
    return !!window.PublicKeyCredential && !!navigator.credentials;
  }

  /**
   * A new passkey, made by this device, the person's phone or a security key:
   * the browser's credential, as JSON.
   */
  public create(options: IFsPasskeyCreationOptions): Observable<string> {
    return this._getCredential(() => navigator.credentials.create({ publicKey: this._getCreationOptions(options) }))
      .pipe(
        map((credential) => this._getRegistrationJson(credential)),
      );
  }

  /**
   * The challenge signed by one of the account's passkeys: the browser's
   * credential, as JSON.
   */
  public get(options: IFsPasskeyRequestOptions): Observable<string> {
    return this._getCredential(() => navigator.credentials.get({ publicKey: this._getRequestOptions(options) }))
      .pipe(
        map((credential) => this._getAssertionJson(credential)),
      );
  }

  private _getCredential(request: () => Promise<Credential>): Observable<PublicKeyCredential> {
    if (!this.isSupported) {
      return throwError(() => new Error('This browser does not support passkeys'));
    }

    return defer(() => request())
      .pipe(
        map((credential) => credential as PublicKeyCredential),
        catchError((error) => throwError(() => this._getError(error))),
      );
  }

  private _getCreationOptions(options: IFsPasskeyCreationOptions): PublicKeyCredentialCreationOptions {
    return {
      ...options,
      challenge: this._decode(options.challenge),
      user: {
        ...options.user,
        id: this._decode(options.user.id),
      },
      excludeCredentials: this._getDescriptors(options.excludeCredentials),
    };
  }

  private _getRequestOptions(options: IFsPasskeyRequestOptions): PublicKeyCredentialRequestOptions {
    return {
      ...options,
      challenge: this._decode(options.challenge),
      allowCredentials: this._getDescriptors(options.allowCredentials),
    };
  }

  private _getDescriptors(descriptors: IFsPasskeyCredentialDescriptor[] = []): PublicKeyCredentialDescriptor[] {
    return descriptors
      .map((descriptor) => ({
        ...descriptor,
        id: this._decode(descriptor.id),
      }));
  }

  private _getRegistrationJson(credential: PublicKeyCredential): string {
    const response = credential.response as AuthenticatorAttestationResponse;

    return JSON.stringify({
      id: credential.id,
      rawId: this._encode(credential.rawId),
      type: credential.type,
      response: {
        clientDataJSON: this._encode(response.clientDataJSON),
        attestationObject: this._encode(response.attestationObject),
        transports: response.getTransports ? response.getTransports() : [],
      },
    });
  }

  private _getAssertionJson(credential: PublicKeyCredential): string {
    const response = credential.response as AuthenticatorAssertionResponse;

    return JSON.stringify({
      id: credential.id,
      rawId: this._encode(credential.rawId),
      type: credential.type,
      response: {
        clientDataJSON: this._encode(response.clientDataJSON),
        authenticatorData: this._encode(response.authenticatorData),
        signature: this._encode(response.signature),
        userHandle: response.userHandle ? this._encode(response.userHandle) : null,
      },
    });
  }

  // The browser's own words name the API, not what happened
  private _getError(error: DOMException | Error): Error {
    if (error?.name === 'NotAllowedError') {
      return new Error('No passkey was used. It was cancelled or took too long.');
    }

    if (error?.name === 'InvalidStateError') {
      return new Error('This device already has a passkey for your account');
    }

    if (error?.name === 'SecurityError') {
      return new Error('Passkeys cannot be used on this site\'s address');
    }

    return new Error('The passkey could not be used');
  }

  private _encode(buffer: ArrayBuffer): string {
    const binary = Array.from(new Uint8Array(buffer))
      .map((byte) => String.fromCharCode(byte))
      .join('');

    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  private _decode(value: string): ArrayBuffer {
    const base64 = value
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));

    return Uint8Array.from(binary, (character) => character.charCodeAt(0)).buffer;
  }

}
