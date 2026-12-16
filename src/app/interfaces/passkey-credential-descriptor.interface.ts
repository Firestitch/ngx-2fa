/**
 * One of the account's passkeys, as the server names it to the browser:
 * its id base64url.
 */
export interface IFsPasskeyCredentialDescriptor {
  type: PublicKeyCredentialType;
  id: string;
  transports?: AuthenticatorTransport[];
}
