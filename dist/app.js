"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const server_1 = require("@apollo/server");
const express5_1 = require("@as-integrations/express5");
const drainHttpServer_1 = require("@apollo/server/plugin/drainHttpServer");
const cors_1 = __importDefault(require("cors"));
const body_parser_1 = __importDefault(require("body-parser"));
const dotenv_1 = __importDefault(require("dotenv"));
const socket_io_1 = require("socket.io");
const auth_service_1 = require("./modules/auth/auth.service");
const auth_middleware_1 = require("./modules/auth/auth.middleware");
const checkin_service_1 = require("./modules/checkin/checkin.service");
const cloudinary_service_1 = require("./modules/upload/cloudinary.service");
dotenv_1.default.config();
const app = (0, express_1.default)();
const httpServer = http_1.default.createServer(app);
// Socket.io setup
const io = new socket_io_1.Server(httpServer, {
    cors: {
        origin: "*",
    },
});
io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);
    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });
});
const authService = new auth_service_1.AuthService();
const checkInService = new checkin_service_1.CheckInService();
const cloudinaryService = new cloudinary_service_1.CloudinaryService();
const typeDefs = `#graphql
  type User {
    id: ID!
    username: String!
    email: String!
    avatarUrl: String
    createdAt: String!
  }

  type AuthPayload {
    accessToken: String!
    refreshToken: String!
    user: User!
  }

  type CheckIn {
    id: ID!
    caption: String
    imageUrls: [String!]!
    lat: Float!
    lng: Float!
    userId: String!
    createdAt: String!
  }

  type Query {
    hello: String
    me: User
    nearbyCheckIns(lat: Float!, lng: Float!, radiusMeters: Float!): [CheckIn!]!
  }

  type Mutation {
    register(username: String!, email: String!, password: String!): AuthPayload!
    login(usernameOrEmail: String!, password: String!): AuthPayload!
    refreshToken(token: String!): AuthPayload!
    createCheckIn(
      caption: String
      imageUrls: [String!]!
      lat: Float!
      lng: Float!
    ): CheckIn!
  }
`;
const resolvers = {
    Query: {
        hello: () => "Hello from GeoMoments Backend!",
        me: (_parent, _args, context) => {
            if (!context.isAuth || !context.userId) {
                return null;
            }
            return { id: context.userId };
        },
        nearbyCheckIns: async (_parent, args) => {
            const checkIns = await checkInService.getNearby(args.lat, args.lng, args.radiusMeters);
            return checkIns;
        },
    },
    Mutation: {
        register: async (_parent, args) => {
            return authService.register(args.username, args.email, args.password);
        },
        login: async (_parent, args) => {
            return authService.login(args.usernameOrEmail, args.password);
        },
        refreshToken: async (_parent, args) => {
            return authService.refreshToken(args.token);
        },
        createCheckIn: async (_parent, args, context) => {
            if (!context.isAuth || !context.userId) {
                throw new Error("Bạn cần đăng nhập để check-in");
            }
            const checkIn = await checkInService.create({
                caption: args.caption,
                imageUrls: args.imageUrls,
                lat: args.lat,
                lng: args.lng,
            }, context.userId);
            return checkIn;
        },
    },
};
const server = new server_1.ApolloServer({
    typeDefs,
    resolvers,
    plugins: [(0, drainHttpServer_1.ApolloServerPluginDrainHttpServer)({ httpServer })],
});
const startServer = async () => {
    await server.start();
    app.use("/graphql", (0, cors_1.default)(), body_parser_1.default.json(), (0, express5_1.expressMiddleware)(server, {
        context: async ({ req }) => {
            const auth = (0, auth_middleware_1.authMiddleware)(req);
            return auth;
        },
    }));
    app.post("/upload", body_parser_1.default.json({ limit: "10mb" }), async (req, res) => {
        const imageBase64 = req.body.imageBase64;
        if (!imageBase64) {
            res.status(400).json({ error: "imageBase64 is required" });
            return;
        }
        try {
            const url = await cloudinaryService.uploadImage(imageBase64);
            res.json({ url });
        }
        catch {
            res.status(500).json({ error: "Upload failed" });
        }
    });
    const PORT = process.env.PORT || 4000;
    httpServer.listen(PORT, () => {
        console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`);
        console.log(`🔌 Socket.io ready at http://localhost:${PORT}`);
    });
};
startServer();
