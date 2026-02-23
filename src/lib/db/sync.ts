import { getUnsyncedItems, markAsSynced, clearSyncedItems } from '@/lib/db/offline';
import { useAppStore } from '@/lib/store';

/**
 * Process the sync queue - push local changes to remote when online.
 * Currently a placeholder for Supabase integration.
 */
export async function processSyncQueue(): Promise<void> {
  const store = useAppStore.getState();

  if (!store.isOnline) return;

  store.setIsSyncing(true);

  try {
    const unsyncedItems = await getUnsyncedItems();

    if (unsyncedItems.length === 0) {
      store.setPendingSyncCount(0);
      return;
    }

    store.setPendingSyncCount(unsyncedItems.length);

    // TODO: When Supabase is configured, process each item:
    // for (const item of unsyncedItems) {
    //   const table = supabase.from(item.table_name);
    //   switch (item.action) {
    //     case 'create': await table.insert(item.data); break;
    //     case 'update': await table.update(item.data).eq('id', item.record_id); break;
    //     case 'delete': await table.delete().eq('id', item.record_id); break;
    //   }
    // }

    // For now, mark all as synced (offline-only mode)
    const ids = unsyncedItems
      .map((item) => item.id)
      .filter((id): id is number => id !== undefined);

    if (ids.length > 0) {
      await markAsSynced(ids);
    }

    await clearSyncedItems();
    store.setPendingSyncCount(0);
  } catch (error) {
    console.error('Sync failed:', error);
  } finally {
    store.setIsSyncing(false);
  }
}

/**
 * Pull remote changes from Supabase (placeholder).
 */
export async function pullRemoteChanges(): Promise<void> {
  // TODO: Implement when Supabase is configured
  // Use last_synced_at timestamp to pull only new changes
  // Apply last-write-wins conflict resolution
}

/**
 * Full sync: push local, then pull remote.
 */
export async function fullSync(): Promise<void> {
  await processSyncQueue();
  await pullRemoteChanges();
}
