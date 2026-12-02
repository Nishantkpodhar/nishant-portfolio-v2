import { MessageModel } from "../models/message.model.js";
import type { Message, MessageStatus } from "../models/message.model.js";
import type { PortfolioLocale } from "../models/model.types.js";
import type { GeoLocation } from "./geo-location.service.js";
import type { ContactSubmission } from "../validators/public.schemas.js";

export interface PersistContactInput extends ContactSubmission {
  idempotencyKey: string;
  language_id: PortfolioLocale;
  location: GeoLocation;
}

export interface ContactRepository {
  findByIdempotencyKey(key: string): Promise<Message | null>;
  create(value: Record<string, unknown>): Promise<Message>;
}

const messageRepository: ContactRepository = {
  findByIdempotencyKey: (key) => MessageModel.findOne({ idempotencyKey: key }).exec(),
  create: (value) => MessageModel.create(value as Partial<Message>),
};

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export async function persistContactMessage(
  input: PersistContactInput,
  repository: ContactRepository = messageRepository,
): Promise<{ duplicate: boolean; createdAt: Date }> {
  const existing = await repository.findByIdempotencyKey(input.idempotencyKey);
  if (existing) {
    return { duplicate: true, createdAt: existing.createdAt ?? new Date() };
  }

  const data = {
    name: input.name,
    email: input.email,
    subject: input.subject,
    message: input.message,
    language_id: input.language_id,
    status: "new" satisfies MessageStatus,
    idempotencyKey: input.idempotencyKey,
    country: input.location.country,
    countryCode: input.location.countryCode,
    region: input.location.region,
    city: input.location.city,
    timezone: input.location.timezone,
    locationSource: input.location.locationSource,
  };

  try {
    const created = await repository.create(data);
    return { duplicate: false, createdAt: created.createdAt ?? new Date() };
  } catch (error) {
    if (!isDuplicateKey(error)) throw error;
    const existingAfterRace = await repository.findByIdempotencyKey(input.idempotencyKey);
    if (!existingAfterRace) throw error;
    return { duplicate: true, createdAt: existingAfterRace.createdAt ?? new Date() };
  }
}
