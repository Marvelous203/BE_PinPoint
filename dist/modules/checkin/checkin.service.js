"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CheckInService = void 0;
const prismaClient_1 = require("../../prismaClient");
class CheckInService {
    async create(input, userId) {
        const checkIn = await prismaClient_1.prisma.checkIn.create({
            data: {
                caption: input.caption,
                imageUrls: input.imageUrls,
                lat: input.lat,
                lng: input.lng,
                userId,
            },
            include: {
                user: true,
            },
        });
        return checkIn;
    }
    async getNearby(lat, lng, radiusMeters) {
        const result = await prismaClient_1.prisma.$queryRaw `
      SELECT
        "id",
        "caption",
        "imageUrls",
        "lat",
        "lng",
        "userId",
        "createdAt"
      FROM "CheckIn"
      WHERE ST_DWithin(
        "location",
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
        ${radiusMeters}
      )
      ORDER BY "createdAt" DESC
    `;
        return result;
    }
}
exports.CheckInService = CheckInService;
