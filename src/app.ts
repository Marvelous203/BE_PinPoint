import express, { Request } from "express";
import http from "http";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import cors, { CorsRequest } from "cors";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import { Server } from "socket.io";
import { AuthService } from "./modules/auth/auth.service";
import { authMiddleware, AuthContext } from "./modules/auth/auth.middleware";
import { CheckInService } from "./modules/checkin/checkin.service";
import { CloudinaryService } from "./modules/upload/cloudinary.service";

dotenv.config();

const app = express();
const httpServer = http.createServer(app);

// Socket.io setup
const io = new Server(httpServer, {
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

const authService = new AuthService();
const checkInService = new CheckInService();
const cloudinaryService = new CloudinaryService();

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

  enum CheckInType {
    VUI_CHOI
    AN_UONG
  }

  enum CheckInStatus {
    DANG_HOAT_DONG
    TAM_NGUNG_HOAT_DONG
    DUNG_HOAT_DONG
  }

  type CheckIn {
    id: ID!
    caption: String
    imageUrls: [String!]!
    lat: Float!
    lng: Float!
    userId: String!
    createdAt: String!
    likeCount: Int!
    type: CheckInType
    status: CheckInStatus
  }

  type Query {
    hello: String
    me: User
    nearbyCheckIns(lat: Float!, lng: Float!, radiusMeters: Float!): [CheckIn!]!
    allCheckIns: [CheckIn!]!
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
      type: CheckInType
      status: CheckInStatus
    ): CheckIn!
  }
`;

interface GraphQLContext extends AuthContext {}

const resolvers = {
  Query: {
    hello: () => "Hello from GeoMoments Backend!",
    me: (_parent: unknown, _args: unknown, context: GraphQLContext) => {
      if (!context.isAuth || !context.userId) {
        return null;
      }
      return { id: context.userId };
    },
    nearbyCheckIns: async (
      _parent: unknown,
      args: { lat: number; lng: number; radiusMeters: number }
    ) => {
      const checkIns = await checkInService.getNearby(
        args.lat,
        args.lng,
        args.radiusMeters
      );
      return checkIns;
    },
    allCheckIns: async () => {
      const checkIns = await checkInService.getAll();
      return checkIns;
    },
  },
  Mutation: {
    register: async (
      _parent: unknown,
      args: { username: string; email: string; password: string }
    ) => {
      return authService.register(args.username, args.email, args.password);
    },
    login: async (
      _parent: unknown,
      args: { usernameOrEmail: string; password: string }
    ) => {
      return authService.login(args.usernameOrEmail, args.password);
    },
    refreshToken: async (_parent: unknown, args: { token: string }) => {
      return authService.refreshToken(args.token);
    },
    createCheckIn: async (
      _parent: unknown,
      args: {
        caption?: string;
        imageUrls: string[];
        lat: number;
        lng: number;
        type?: "VUI_CHOI" | "AN_UONG";
        status?: "DANG_HOAT_DONG" | "TAM_NGUNG_HOAT_DONG" | "DUNG_HOAT_DONG";
      },
      context: GraphQLContext
    ) => {
      if (!context.isAuth || !context.userId) {
        throw new Error("Bạn cần đăng nhập để check-in");
      }

      const checkIn = await checkInService.create(
        {
          caption: args.caption,
          imageUrls: args.imageUrls,
          lat: args.lat,
          lng: args.lng,
          type: args.type,
          status: args.status,
        },
        context.userId
      );

      return checkIn;
    },
  },
};

const server = new ApolloServer<GraphQLContext>({
  typeDefs,
  resolvers,
  plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
});

const startServer = async () => {
  await server.start();

  app.use(cors<CorsRequest>());

  app.use(
    "/graphql",
    bodyParser.json(),
    expressMiddleware(server, {
      context: async ({ req }) => {
        const auth = authMiddleware(req as Request);
        return auth;
      },
    })
  );

  app.post("/upload", bodyParser.json({ limit: "10mb" }), async (req, res) => {
    const imageBase64 = (req.body as { imageBase64?: string }).imageBase64;
    if (!imageBase64) {
      res.status(400).json({ error: "imageBase64 is required" });
      return;
    }
    try {
      const url = await cloudinaryService.uploadImage(imageBase64);
      res.json({ url });
    } catch {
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
