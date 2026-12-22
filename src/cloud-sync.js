// Authentication is owned by Supabase. This module only coordinates progress saves.
export class ProgressConflict extends Error {
  constructor() {
    super("Progress changed on another device.");
    this.name = "ProgressConflict";
  }
}
export class ProgressSync {
  constructor({ read, write, onStatus = () => {}, onSynced = () => {} }) {
    this.read = read;
    this.write = write;
    this.onStatus = onStatus;
    this.onSynced = onSynced;
    this.userId = null;
    this.revision = 0;
    this.pending = null;
    this.running = null;
    this.generation = 0;
    this.conflict = false;
    this.paused = false;
  }
  async open(userId) {
    this.generation++;
    this.userId = userId;
    this.pending = null;
    this.conflict = false;
    this.paused = false;
    const generation = this.generation;
    this.onStatus("loading");
    const row = await this.read(userId);
    if (generation !== this.generation) return { cancelled: true };
    this.revision = row?.revision || 0;
    this.onStatus("saved");
    return { data: row?.data || null, revision: this.revision };
  }
  enqueue(data) {
    if (!this.userId || this.conflict) return;
    this.pending = structuredClone(data);
    if (this.paused) {
      this.onStatus("offline");
      return Promise.resolve();
    }
    this.onStatus("saving");
    if (!this.running)
      this.running = this.drain().finally(() => {
        this.running = null;
        // A sign-out/sign-in can happen while the previous request is settling.
        if (this.pending && this.userId && !this.conflict && !this.paused)
          this.enqueue(this.pending);
      });
    return this.running;
  }
  async drain() {
    const generation = this.generation,
      userId = this.userId;
    while (this.pending && generation === this.generation) {
      const data = this.pending;
      this.pending = null;
      try {
        const result = await this.write(data, this.revision, userId);
        if (generation !== this.generation) return;
        if (
          !Number.isSafeInteger(result?.revision) ||
          result.revision !== this.revision + 1
        )
          throw Error("Invalid progress save response.");
        this.revision = result.revision;
        this.onSynced(data, this.revision);
      } catch (error) {
        if (generation !== this.generation) return;
        this.pending = this.pending || data;
        this.paused = true;
        if (error instanceof ProgressConflict) {
          this.conflict = true;
          this.onStatus("conflict");
        } else this.onStatus("offline");
        // Retain the snapshot, but wait for an explicit retry or online event.
        return;
      }
    }
    if (
      generation === this.generation &&
      userId === this.userId &&
      !this.pending
    )
      this.onStatus("saved");
  }
  retry() {
    if (this.pending && !this.running && !this.conflict) {
      this.paused = false;
      return this.enqueue(this.pending);
    }
  }
  close() {
    this.generation++;
    this.userId = null;
    this.pending = null;
    this.conflict = false;
    this.paused = false;
    this.revision = 0;
  }
}
