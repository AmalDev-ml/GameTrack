import { Router } from "express";
import { prisma } from "../config/db.js";
import protect from "../utils/authMiddleware.js";

const route = Router();

// Search games using CheapShark API
route.get("/search", protect, async (req, res) => {
  try {
    const { title } = req.query;
    if (!title) {
      return res.status(400).json({
        status: "failed",
        msg: "Title query parameter is required",
      });
    }

    const response = await fetch(
      `https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(title)}`,
      {
        headers: {
          "User-Agent": "GameTrack/1.0 (contact@gametrack.local)",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`CheapShark API returned status ${response.status}`);
    }

    const data = await response.json();

    // Map CheapShark shape to our standardized format
    const games = data.map((game) => ({
      id: game.gameID,
      title: game.external,
      coverUrl: game.thumb,
      cheapestPrice: game.cheapest,
      steamAppID: game.steamAppID,
    }));

    res.json({
      status: "success",
      results: games,
    });
  } catch (error) {
    console.error("Search error:", error.message);
    res.status(500).json({
      status: "error",
      msg: "Failed to search games, please try again later",
      error: error.message,
    });
  }
});

// Get user wishlist
route.get("/wishlist", protect, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        wishlist: true,
      },
    });

    res.json({
      status: "success",
      wishlist: user.wishlist,
    });
  } catch (error) {
    console.error("Wishlist fetch error:", error.message);
    res.status(500).json({
      status: "error",
      msg: "Failed to fetch wishlist",
      error: error.message,
    });
  }
});

// Add game to wishlist
route.post("/wishlist", protect, async (req, res) => {
  try {
    const { id, title, coverUrl } = req.body;

    if (!id || !title) {
      return res.status(400).json({
        status: "failed",
        msg: "Game id and title are required",
      });
    }

    // 1. Upsert game in the Game table so that it exists
    const game = await prisma.game.upsert({
      where: { id: String(id) },
      update: {
        title,
        coverUrl: coverUrl || null,
      },
      create: {
        id: String(id),
        title,
        coverUrl: coverUrl || null,
      },
    });

    // 2. Add game to user's wishlist relations
    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        wishlist: {
          connect: { id: game.id },
        },
      },
    });

    res.status(201).json({
      status: "success",
      msg: "Game added to wishlist",
      game,
    });
  } catch (error) {
    console.error("Add to wishlist error:", error.message);
    res.status(500).json({
      status: "error",
      msg: "Failed to add game to wishlist",
      error: error.message,
    });
  }
});

// Remove game from wishlist
route.delete("/wishlist/:id", protect, async (req, res) => {
  try {
    const gameId = req.params.id;

    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        wishlist: {
          disconnect: { id: gameId },
        },
      },
    });

    res.json({
      status: "success",
      msg: "Game removed from wishlist",
    });
  } catch (error) {
    console.error("Remove from wishlist error:", error.message);
    res.status(500).json({
      status: "error",
      msg: "Failed to remove game from wishlist",
      error: error.message,
    });
  }
});

// Get detailed game info and deals from CheapShark API
route.get("/details/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        status: "failed",
        msg: "Game ID parameter is required",
      });
    }

    const response = await fetch(
      `https://www.cheapshark.com/api/1.0/games?id=${encodeURIComponent(id)}`,
      {
        headers: {
          "User-Agent": "GameTrack/1.0 (contact@gametrack.local)",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`CheapShark API returned status ${response.status}`);
    }

    const data = await response.json();

    res.json({
      status: "success",
      data,
    });
  } catch (error) {
    console.error("Fetch details error:", error.message);
    res.status(500).json({
      status: "error",
      msg: "Failed to fetch game details, please try again later",
      error: error.message,
    });
  }
});

export default route;
