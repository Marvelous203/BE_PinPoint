import { prisma } from "../../prismaClient";

// Service for CheckIn operations
export interface CreateCheckInInput {
  caption?: string;
  imageUrls: string[];
  lat: number;
  lng: number;
  type?: CheckInType;
  status?: CheckInStatus;
}
export type CheckInType = "VUI_CHOI" | "AN_UONG";
export type CheckInStatus =
  | "DANG_HOAT_DONG"
  | "TAM_NGUNG_HOAT_DONG"
  | "DUNG_HOAT_DONG";
export class CheckInService {
  async create(input: CreateCheckInInput, userId: string) {
    const checkIn = await prisma.checkIn.create({
      data: {
        caption: input.caption,
        imageUrls: input.imageUrls,
        lat: input.lat,
        lng: input.lng,
        userId,
        type: input.type,
        status: input.status,
      } as any,
    });

    return checkIn;
  }

  async getNearby(lat: number, lng: number, radiusMeters: number) {
    const result = await prisma.$queryRaw<
      {
        id: string;
        caption: string | null;
        imageUrls: string[];
        lat: number;
        lng: number;
        userId: string;
        createdAt: Date;
        likeCount: number;
        type: "VUI_CHOI" | "AN_UONG" | null;
        status:
          | "DANG_HOAT_DONG"
          | "TAM_NGUNG_HOAT_DONG"
          | "DUNG_HOAT_DONG"
          | null;
      }[]
    >`
      SELECT
        "id",
        "caption",
        "imageUrls",
        "lat",
        "lng",
        "userId",
        "createdAt",
        "likeCount",
        "type",
        "status"
      FROM "CheckIn"
      WHERE ST_DWithin(
        "location",
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
        ${radiusMeters}
      )
      ORDER BY "createdAt" DESC
    `;

    return result.map((c) => ({
      ...c,
      createdAt:
        c.createdAt instanceof Date
          ? c.createdAt.toISOString()
          : new Date(c.createdAt).toISOString(),
    }));
  }
  // createdAt Date to ISO string
  async getAll() {
    const checkIns = await prisma.checkIn.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    return checkIns.map((c) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
    }));
  }
}
