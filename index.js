import { Client, GatewayIntentBits, ChannelType } from "discord.js";

const TOKEN = process.env.TOKEN;
const GUILD_ID = "1433970404959191121";

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers
    ]
});

// Liste des compteurs créés
let counters = [];

// ===== Fonction de mise à jour =====
async function updateCounter(guild, counter) {
    const role = guild.roles.cache.get(counter.roleId);
    const channel = guild.channels.cache.get(counter.channelId);

    if (!role || !channel) return;

    // Force Discord à charger les membres du rôle
    await guild.members.fetch();

    const count = role.members.size;
    await channel.setName(`${counter.baseName} : ${count}`);
}

// ===== Mise à jour automatique =====
setInterval(async () => {
    const guild = client.guilds.cache.get(GUILD_ID);
    if (!guild) return;

    await guild.members.fetch(); // important !

    for (const counter of counters) {
        await updateCounter(guild, counter);
    }
}, 300000);

// ===== Quand le bot est prêt =====
client.on("ready", async () => {
    console.log(`🤖 Bot connecté : ${client.user.tag}`);

    const guild = client.guilds.cache.get(GUILD_ID);

    // Charge tous les membres au démarrage
    await guild.members.fetch();
    console.log("👥 Tous les membres ont été chargés.");
});

// ===== Commandes =====
client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const guild = interaction.guild;

    // /compter
    if (interaction.commandName === "compter") {
        const type = interaction.options.getString("type");
        const roleId = interaction.options.getString("roleid");

        const role = guild.roles.cache.get(roleId);
        if (!role)
            return interaction.reply({ content: "❌ Rôle introuvable.", ephemeral: true });

        // Charge tous les membres avant de compter
        await guild.members.fetch();

        const count = role.members.size;
        const baseName = role.name;

        try {
            const channel = await guild.channels.create({
                name: `${baseName} : ${count}`,
                type: type === "text" ? ChannelType.GuildText : ChannelType.GuildAnnouncement
            });

            counters.push({
                roleId,
                channelId: channel.id,
                baseName
            });

            return interaction.reply(`✔ Salon créé : <#${channel.id}>`);
        } catch (e) {
            console.error(e);
            return interaction.reply({
                content: "❌ Impossible de créer le salon. Vérifie les permissions du bot.",
                ephemeral: true
            });
        }
    }

    // /forcer
    if (interaction.commandName === "forcer") {
        await guild.members.fetch();

        for (const counter of counters) {
            await updateCounter(guild, counter);
        }
        return interaction.reply("🔄 Compteurs mis à jour !");
    }
});

// ===== Lancer le bot =====
client.login(TOKEN);
