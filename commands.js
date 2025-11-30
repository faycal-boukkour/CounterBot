import { REST, Routes, SlashCommandBuilder } from "discord.js";

// TON TOKEN
const TOKEN = process.env.TOKEN;
const CLIENT_ID = "1442846554107940984";
const GUILD_ID = "1433970404959191121";

// Liste des commandes
const commands = [

    // /compter
    new SlashCommandBuilder()
        .setName("compter")
        .setDescription("Créer un compteur pour un rôle")
        .addStringOption(option =>
            option.setName("type")
                .setDescription("Type de salon")
                .setRequired(true)
                .addChoices(
                    { name: "Salon textuel", value: "text" },
                    { name: "Salon annonce", value: "announcement" }
                )
        )
        .addStringOption(option =>
            option.setName("roleid")
                .setDescription("ID du rôle à compter")
                .setRequired(true)
        ),

    // /forcer
    new SlashCommandBuilder()
        .setName("forcer")
        .setDescription("Mettre à jour tous les compteurs")

].map(cmd => cmd.toJSON());

// Enregistrement
const rest = new REST({ version: "10" }).setToken(TOKEN);

(async () => {
    try {
        console.log("🚀 Enregistrement des commandes...");
        await rest.put(
            Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
            { body: commands }
        );
        console.log("✔ Commandes enregistrées !");
    } catch (error) {
        console.error(error);
    }
})();
