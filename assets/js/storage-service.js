// Storage Service - Handles all data persistence
class StorageService {
    constructor(storageKey = 'expensave') {
        this.storageKey = storageKey;
        this.cache = new Map();
        this.observers = new Map();
        this.init();
    }

    // Initialize storage
    init() {
        // Check if localStorage is available
        if (!this.isLocalStorageAvailable()) {
            console.warn('localStorage is not available. Using in-memory storage.');
            return;
        }

        // Migrate from old storage if needed
        this.migrateFromOldStorage();
    }

    // Check if localStorage is available
    isLocalStorageAvailable() {
        try {
            const testKey = '__test__';
            localStorage.setItem(testKey, testKey);
            localStorage.removeItem(testKey);
            return true;
        } catch (e) {
            return false;
        }
    }

    // Migrate from old storage versions
    migrateFromOldStorage() {
        const oldKeys = [
            'expense-tracker-data',
            'expenseData',
            'expenses'
        ];

        oldKeys.forEach(oldKey => {
            const oldData = localStorage.getItem(oldKey);
            if (oldData) {
                try {
                    const parsed = JSON.parse(oldData);
                    this.set(oldKey.replace('-data', ''), parsed);
                    localStorage.removeItem(oldKey);
                    console.log(`Migrated data from ${oldKey}`);
                } catch (error) {
                    console.error(`Failed to migrate from ${oldKey}:`, error);
                }
            }
        });
    }

    // Set data with key
    set(key, value) {
        const fullKey = `${this.storageKey}:${key}`;
        
        try {
            const serialized = JSON.stringify(value);
            localStorage.setItem(fullKey, serialized);
            this.cache.set(fullKey, value);
            this.notifyObservers(key, value);
            return true;
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            
            // Fallback to in-memory storage
            this.cache.set(fullKey, value);
            this.notifyObservers(key, value);
            return false;
        }
    }

    // Get data by key
    get(key, defaultValue = null) {
        const fullKey = `${this.storageKey}:${key}`;
        
        // Check cache first
        if (this.cache.has(fullKey)) {
            return this.cache.get(fullKey);
        }

        // Try to get from localStorage
        try {
            const item = localStorage.getItem(fullKey);
            if (item === null) {
                return defaultValue;
            }

            const parsed = JSON.parse(item);
            this.cache.set(fullKey, parsed);
            return parsed;
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return defaultValue;
        }
    }

    // Remove data by key
    remove(key) {
        const fullKey = `${this.storageKey}:${key}`;
        
        try {
            localStorage.removeItem(fullKey);
        } catch (error) {
            console.error('Error removing from localStorage:', error);
        }
        
        this.cache.delete(fullKey);
        this.notifyObservers(key, null);
        return true;
    }

    // Clear all data
    clear() {
        try {
            // Remove all keys with our prefix
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key.startsWith(`${this.storageKey}:`)) {
                    keysToRemove.push(key);
                }
            }
            
            keysToRemove.forEach(key => {
                localStorage.removeItem(key);
            });
        } catch (error) {
            console.error('Error clearing localStorage:', error);
        }
        
        this.cache.clear();
        this.notifyObservers('*', null);
        return true;
    }

    // Get all data
    getAll() {
        const data = {};
        
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key.startsWith(`${this.storageKey}:`)) {
                    const itemKey = key.replace(`${this.storageKey}:`, '');
                    const item = localStorage.getItem(key);
                    data[itemKey] = JSON.parse(item);
                }
            }
        } catch (error) {
            console.error('Error getting all data:', error);
        }
        
        return data;
    }

    // Get storage information
    getInfo() {
        let totalSize = 0;
        let itemCount = 0;
        
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key.startsWith(`${this.storageKey}:`)) {
                    const item = localStorage.getItem(key);
                    totalSize += key.length + item.length;
                    itemCount++;
                }
            }
        } catch (error) {
            console.error('Error getting storage info:', error);
        }
        
        return {
            totalSize: totalSize,
            itemCount: itemCount,
            usedSpace: `${(totalSize / 1024).toFixed(2)} KB`,
            quota: this.getQuotaInfo()
        };
    }

    // Get quota information
    getQuotaInfo() {
        try {
            if (navigator.storage && navigator.storage.estimate) {
                return navigator.storage.estimate()
                    .then(estimate => ({
                        usage: estimate.usage,
                        quota: estimate.quota,
                        percentage: ((estimate.usage / estimate.quota) * 100).toFixed(2)
                    }))
                    .catch(() => 'Tidak tersedia');
            }
        } catch (error) {
            // Ignore errors
        }
        
        return 'Tidak tersedia';
    }

    // Backup all data
    backup() {
        const data = this.getAll();
        const backup = {
            version: '1.0.0',
            timestamp: new Date().toISOString(),
            data: data
        };
        
        return backup;
    }

    // Restore from backup
    restore(backupData) {
        if (!backupData.data || typeof backupData.data !== 'object') {
            throw new Error('Format backup tidak valid');
        }
        
        // Clear existing data
        this.clear();
        
        // Restore data
        Object.entries(backupData.data).forEach(([key, value]) => {
            this.set(key, value);
        });
        
        return true;
    }

    // Export data to file
    exportToFile(fileName = 'expensave-backup') {
        const backup = this.backup();
        const blob = new Blob([JSON.stringify(backup, null, 2)], {
            type: 'application/json'
        });
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName}-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        return backup;
    }

    // Import data from file
    importFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const backupData = JSON.parse(e.target.result);
                    this.restore(backupData);
                    resolve(backupData);
                } catch (error) {
                    reject(new Error('Format file tidak valid'));
                }
            };
            
            reader.onerror = () => {
                reject(new Error('Gagal membaca file'));
            };
            
            reader.readAsText(file);
        });
    }

    // Observer pattern for data changes
    observe(key, callback) {
        if (!this.observers.has(key)) {
            this.observers.set(key, new Set());
        }
        this.observers.get(key).add(callback);
        
        // Return unsubscribe function
        return () => {
            const observers = this.observers.get(key);
            if (observers) {
                observers.delete(callback);
                if (observers.size === 0) {
                    this.observers.delete(key);
                }
            }
        };
    }

    // Notify observers of changes
    notifyObservers(key, value) {
        // Notify specific observers
        if (this.observers.has(key)) {
            this.observers.get(key).forEach(callback => {
                try {
                    callback(value, key);
                } catch (error) {
                    console.error('Error in observer callback:', error);
                }
            });
        }
        
        // Notify wildcard observers
        if (this.observers.has('*')) {
            this.observers.get('*').forEach(callback => {
                try {
                    callback(value, key);
                } catch (error) {
                    console.error('Error in wildcard observer callback:', error);
                }
            });
        }
    }

    // Transaction support (basic)
    transaction(key, updater) {
        const currentValue = this.get(key, []);
        const newValue = updater(currentValue);
        return this.set(key, newValue);
    }

    // Batch operations
    batch(operations) {
        const results = [];
        
        operations.forEach(({ type, key, value }) => {
            switch (type) {
                case 'set':
                    results.push(this.set(key, value));
                    break;
                case 'remove':
                    results.push(this.remove(key));
                    break;
                case 'get':
                    results.push(this.get(key));
                    break;
            }
        });
        
        return results;
    }

    // Get keys with prefix
    keys() {
        const keys = [];
        
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key.startsWith(`${this.storageKey}:`)) {
                    keys.push(key.replace(`${this.storageKey}:`, ''));
                }
            }
        } catch (error) {
            console.error('Error getting keys:', error);
        }
        
        return keys;
    }

    // Check if key exists
    has(key) {
        const fullKey = `${this.storageKey}:${key}`;
        
        if (this.cache.has(fullKey)) {
            return true;
        }
        
        try {
            return localStorage.getItem(fullKey) !== null;
        } catch (error) {
            return this.cache.has(fullKey);
        }
    }

    // Get storage size for a specific key
    getSize(key) {
        const fullKey = `${this.storageKey}:${key}`;
        
        try {
            const item = localStorage.getItem(fullKey);
            if (item) {
                return {
                    keySize: key.length,
                    valueSize: item.length,
                    totalSize: key.length + item.length,
                    formatted: `${((key.length + item.length) / 1024).toFixed(2)} KB`
                };
            }
        } catch (error) {
            // Ignore errors
        }
        
        return {
            keySize: 0,
            valueSize: 0,
            totalSize: 0,
            formatted: '0 KB'
        };
    }

    // Compress data (simple string compression)
    compress(data) {
        try {
            return LZString.compressToUTF16(JSON.stringify(data));
        } catch (error) {
            console.error('Compression failed:', error);
            return JSON.stringify(data);
        }
    }

    // Decompress data
    decompress(compressedData) {
        try {
            return JSON.parse(LZString.decompressFromUTF16(compressedData));
        } catch (error) {
            // If decompression fails, try to parse as regular JSON
            try {
                return JSON.parse(compressedData);
            } catch (e) {
                console.error('Decompression failed:', error);
                return null;
            }
        }
    }

    // Set with compression
    setCompressed(key, value) {
        const compressed = this.compress(value);
        return this.set(key, compressed);
    }

    // Get with decompression
    getCompressed(key, defaultValue = null) {
        const compressed = this.get(key);
        if (compressed === null) {
            return defaultValue;
        }
        
        const decompressed = this.decompress(compressed);
        return decompressed !== null ? decompressed : defaultValue;
    }

    // Auto-cleanup old data
    autoCleanup(maxAgeDays = 90) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - maxAgeDays);
        
        const keys = this.keys();
        let cleanedCount = 0;
        
        keys.forEach(key => {
            if (key.startsWith('expense:')) {
                const data = this.get(key);
                if (data && data.createdAt) {
                    const createdDate = new Date(data.createdAt);
                    if (createdDate < cutoffDate) {
                        this.remove(key);
                        cleanedCount++;
                    }
                }
            }
        });
        
        return cleanedCount;
    }

    // Database-like query
    query(collectionKey, predicate) {
        const collection = this.get(collectionKey, []);
        
        if (!Array.isArray(collection)) {
            throw new Error(`Collection ${collectionKey} is not an array`);
        }
        
        return collection.filter(predicate);
    }

    // Database-like find
    find(collectionKey, predicate) {
        const collection = this.get(collectionKey, []);
        
        if (!Array.isArray(collection)) {
            throw new Error(`Collection ${collectionKey} is not an array`);
        }
        
        return collection.find(predicate);
    }

    // Database-like update
    update(collectionKey, predicate, updater) {
        const collection = this.get(collectionKey, []);
        
        if (!Array.isArray(collection)) {
            throw new Error(`Collection ${collectionKey} is not an array`);
        }
        
        let updated = false;
        const newCollection = collection.map(item => {
            if (predicate(item)) {
                updated = true;
                return { ...item, ...updater(item) };
            }
            return item;
        });
        
        if (updated) {
            this.set(collectionKey, newCollection);
        }
        
        return updated;
    }
}

// Create global instance
const storageService = new StorageService('expensave');

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { StorageService, storageService };
} else {
    window.StorageService = StorageService;
    window.storageService = storageService;
}