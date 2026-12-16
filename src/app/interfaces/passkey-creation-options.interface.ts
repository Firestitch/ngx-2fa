import { IFsPasskeyCredentialDescriptor } from './passkey-credential-descriptor.interface';


/**
 * What the browser makes a passkey from (navigator.credentials.create()), as
 * the server sends it: its binary values base64url.
 */
export interface IFsPasskeyCreationOptions {
  challenge: string;
  rp: {
    id: string;
    name: string;
  };
  user: {
    id: string;
    name: string;
    displayName: string;
  };
  pubKeyCredParams: {
    type: PublicKeyCredentialType;
    alg: number;
  }[];
  timeout?: number;
  attestation?: AttestationConveyancePreference;
  excludeCredentials?: IFsPasskeyCredentialDescriptor[];
  authenticatorSelection?: AuthenticatorSelectionCriteria;
}
