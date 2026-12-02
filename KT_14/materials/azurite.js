// C14 — ETTE ANTUD. Azurite: Azure Blob Storage kohapeal.
//
// ★★ SAMA MÕTE MIS C13 EMULAATORIL: kogu ülesanne jookseb ilma pilvekonto
//    ja kaardita. Azurite on Microsofti enda emulaator ja ta räägib SAMA
//    protokolli, mida päris Blob Storage.
//
//   docker run -d --name piletikassa-azurite -p 10000:10000 -p 10001:10001 \
//     mcr.microsoft.com/azure-storage/azurite
//
// ★ KONTO NIMI JA VÕTI ON AVALIKUD JA KÕIGIL SAMAD — see on emulaatori
//   oma, mitte saladus. Päris konto võti on saladus (Ex4).
import { BlobServiceClient, StorageSharedKeyCredential,
         generateBlobSASQueryParameters, BlobSASPermissions } from '@azure/storage-blob';

export const ACCOUNT = 'devstoreaccount1';
export const KEY =
  'Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==';
export const ENDPOINT = process.env.AZURITE_BLOB ?? `http://127.0.0.1:10000/${ACCOUNT}`;

export const CONNECTION_STRING =
  `DefaultEndpointsProtocol=http;AccountName=${ACCOUNT};AccountKey=${KEY};` +
  `BlobEndpoint=${ENDPOINT};`;

export const grant = new StorageSharedKeyCredential(ACCOUNT, KEY);

export function makeService() {
  return BlobServiceClient.fromConnectionString(CONNECTION_STRING);
}

// ★ Iga jooks alustab puhtalt lehelt — muidu mõõdab järgmine jooks
//   eelmise prügi (C09 õppetund).
export async function clearContainers(prefix = 'trial') {
  const service = makeService();
  for await (const k of service.listContainers()) {
    if (k.name.startsWith(prefix)) {
      await service.getContainerClient(k.name).deleteIfExists();
    }
  }
}

// ★★ SAS-MÄRK ON AJALINE JA ÕIGUSTEGA PIIRATUD LINK. Ta on see, mida
//    C13 `getDownloadURL` EI OLE: tal on lõpp.
export function sasLink({ container, blob, minutes = 5, permissions = 'r', from = new Date() }) {
  const params = generateBlobSASQueryParameters({
    containerName: container,
    blobName: blob,
    permissions: BlobSASPermissions.parse(permissions),
    startsOn: new Date(from.getTime() - 60_000),
    expiresOn: new Date(from.getTime() + minutes * 60_000),
  }, grant).toString();
  return `${ENDPOINT}/${container}/${blob}?${params}`;
}
