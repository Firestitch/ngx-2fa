import { IFsPasskeyCredentialDescriptor } from './passkey-credential-descriptor.interface';


/**
 * The challenge a passkey signs (navigator.credentials.get()), as the server
 * sends it: its binary values base64url.
 */
export interface IFsPasskeyRequestOptions {
  challenge: string;
  rpId?: string;
  timeout?: number;
  userVerification?: UserVerificationRequirement;
  allowCredentials?: IFsPasskeyCredentialDescriptor[];
}
