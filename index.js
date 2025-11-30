import { Client, GatewayIntentBits, ChannelType } from "discord.js";
import fs from "fs";

const TOKEN = process.env.TOKEN;

// Création du client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers
    ]
});

// ===== Persistance des compteurs =====
const COUNTERS_FILE = "./counters.json";
let counters = {};

// Charger les compteurs depuis le fichier
function loadCounters() {
    if (fs.existsSync(COUNTERS_FILE)) {
        const data = fs.readFileSync(COUNTERS_FILE);
        counters = JSON.parse(data);
        console.log("✅ Compteurs chargés depuis counters.json");
    } else {
        counters = {};
        console.log("⚠ counters.json introuvable, création à la première sauvegarde");
    }
}

// Sauvegarder les compteurs dans le fichier
function saveCounters() {
    fs.writeFileSync(COUNTERS_FILE, JSON.stringify(counters, null, 2));
}

// ===== Fonction de mise à jour =====
async function updateCounter(guild, counter) {
    const role = guild.roles.cache.get(counter.roleId);
    const channel = guild.channels.cache.get(counter.channelId);

    if (!role || !channel) return;

    try {
        await guild.members.fetch();
        const count = role.members.size;
        await channel.setName(`${counter.baseName} : ${count}`);
    } catch (err) {
        console.error(`Erreur mise à jour compteur ${counter.baseName} sur ${guild.name}:`, err);
    }
}

// ===== Mise à jour automatique toutes les 5 minutes =====
setInterval(async () => {
    for (const guildId in counters) {
        const guild = client.guilds.cache.get(guildId);
        if (!guild) continue;

        for (const counter of counters[guildId]) {
            await updateCounter(guild, counter);
        }
    }
}, 300000);

// ===== Quand le bot est prêt =====
client.on("ready", async () => {
    console.log(`🤖 Bot connecté : ${client.user.tag}`);
    loadCounters();

    for (const guildId in counters) {
        const guild = client.guilds.cache.get(guildId);
        if (!guild) continue;

        await guild.members.fetch();
        console.log(`👥 Membres chargés pour ${guild.name}`);
    }
});

// ===== Commandes =====
client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const guild = interaction.guild;
    if (!guild) return;

    // Initialiser le tableau de counters pour ce serveur
    if (!counters[guild.id]) counters[guild.id] = [];

    // /compter
    if (interaction.commandName === "compter") {
        const roleId = interaction.options.getString("roleid");
        const role = guild.roles.cache.get(roleId);

        if (!role)
            return interaction.reply({ content: "❌ Rôle introuvable.", ephemeral: true });

        try {
            const channel = await guild.channels.create({
                name: `${role.name} : ${role.members.size}`,
                type: ChannelType.GuildText
            });

            const counter = {
                roleId,
                channelId: channel.id,
                baseName: role.name
            };

            counters[guild.id].push(counter);
            saveCounters();

            return interaction.reply(`✔ Salon créé : <#${channel.id}>`);
        } catch (e) {
            console.error(e);
            return interaction.reply({
                content: "❌ Impossible de créer le salon. Vérifie les permissions du bot.",
                ephemeral: true
            });
        }
    }

    // /actualiser
    if (interaction.commandName === "actualiser") {
        for (const counter of counters[guild.id]) {
            await updateCounter(guild, counter);
        }
        return interaction.reply("🔄 Compteurs mis à jour !");
    }
});

// ===== Lancer le bot =====
client.login(TOKEN);
