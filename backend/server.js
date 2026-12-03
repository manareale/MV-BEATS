import { requireAuth } from "./src/all/middleware/requireAuth";
import { validateSongUpdate } from "./src/all/middleware/validateSongUpdate";

const app = express();
app.use(express.json());

app.patch('/api/songs/:id', requireAuth, validateSongUpdate, async (requireAuth, res) => {
    res.json({
        updatedBy: req.user.sub,
        songId: req.params.id,
        changes: req.body,
    });
});

const PORT = process.env.PORT || 3000;
app.listen