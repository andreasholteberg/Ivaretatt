import { AppConfig } from "../config/appConfig";
import { DatabaseStorageProvider } from "./DatabaseStorageProvider";
import { LocalDemoStorageProvider, StorageLike } from "./LocalDemoStorageProvider";
import { StorageProvider } from "./StorageProvider";

export function createStorageProvider(
  config: AppConfig,
  localStorageAdapter: StorageLike = window.localStorage,
  getAccessToken: () => string | undefined = () => undefined
): StorageProvider {
  return config.mode === "demo"
    ? new LocalDemoStorageProvider(localStorageAdapter)
    : new DatabaseStorageProvider(config.storageApiUrl, getAccessToken);
}
