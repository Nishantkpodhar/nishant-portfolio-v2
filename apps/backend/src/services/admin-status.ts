import type { Connection } from "mongoose";

import { UserModel } from "../models/user.model.js";

export interface AdminAccountStatus {
  collectionAvailable: boolean;
  activeAdminCount: number;
}

export async function readAdminAccountStatus(
  database: NonNullable<Connection["db"]>,
): Promise<AdminAccountStatus> {
  const collectionAvailable = await database
    .listCollections({ name: UserModel.collection.name }, { nameOnly: true })
    .hasNext();

  if (!collectionAvailable) {
    return { collectionAvailable: false, activeAdminCount: 0 };
  }

  const activeAdminCount = await UserModel.countDocuments({ status: "active" }).exec();
  return { collectionAvailable: true, activeAdminCount };
}
