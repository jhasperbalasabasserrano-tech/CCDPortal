import type { Message, MessageAttachment } from './portalData'

const dbName = 'eduportal-attachments'
const storeName = 'message-attachments'

function openAttachmentDb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(dbName, 1)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(storeName)) db.createObjectStore(storeName, { keyPath: 'id' })
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function saveMessageAttachment(messageId: string, attachment: MessageAttachment) {
  if (!attachment.dataUrl) return
  const db = await openAttachmentDb()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite')
    const store = transaction.objectStore(storeName)
    store.put({ id: messageId, attachment })
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
  })
  db.close()
}

export async function loadMessageAttachment(messageId: string) {
  const db = await openAttachmentDb()
  const attachment = await new Promise<MessageAttachment | undefined>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly')
    const store = transaction.objectStore(storeName)
    const request = store.get(messageId)
    request.onsuccess = () => resolve(request.result?.attachment)
    request.onerror = () => reject(request.error)
  })
  db.close()
  return attachment
}

export function stripMessageAttachmentData(message: Message): Message {
  if (!message.attachment?.dataUrl) return message
  return {
    ...message,
    attachment: {
      ...message.attachment,
      dataUrl: '',
    },
  }
}
